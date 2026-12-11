/* Digital → Finite state machines — lesson: ASM charts */
(function () {
  'use strict';
  const R = String.raw;
  const F = EL.fsmKit;
  const S = F.svg;
  const MUT = 'var(--c-muted)';
  const lab = (x, y, t, anchor = 'middle') => S.text(x, y, t, { anchor, size: 12, w: 700, col: MUT });
  /** Put a stand-alone SVG string inside another SVG at (x, y), optionally scaled to width w. */
  function nest(svg, x, y, w) {
    const m = svg.match(/^<svg viewBox="0 0 ([\d.]+) ([\d.]+)" width="[\d.]+"/);
    const W = Number(m[1]), H = Number(m[2]);
    const ww = w || W, hh = (H * ww) / W;
    return svg.replace(m[0], '<svg x="' + x + '" y="' + y + '" width="' + F.f1(ww) + '" height="' + F.f1(hh) + '" viewBox="0 0 ' + W + ' ' + H + '"');
  }

  /* ------------------------------------------------------------------ figures */
  /** The three kinds of box. */
  function elementsSvg(narrow) {
    const st = (cx, top) => S.asmState(cx, top, 120, 42, 'Name', ['outputs'], { code: 'code' });
    const dc = (cx, cy) => S.asmDecision(cx, cy, 110, 52, 'condition');
    const cd = (cx, cy) => S.asmCond(cx, cy, 120, 36, ['outputs']);
    const note = (x, y, lines, anchor = 'middle') => lines.map((l, k) => S.text(x, y + k * 15, l, { anchor, size: 11.5, w: 500, col: MUT })).join('');
    if (!narrow) {
      let s = S.open(640, 190, 'The three elements of an ASM chart: state box, decision box and conditional output box');
      const a = st(110, 46), d = dc(320, 67), c = cd(530, 67);
      s += S.arrow([[110, 14], [110, 46]]) + S.line([[110, 88], [110, 112]]);
      s += S.arrow([[320, 14], [320, d.top[1]]]) + S.line([d.bot, [320, 112]]) + S.line([d.r, [398, 67]]);
      s += lab(330, 106, '0', 'start') + lab(386, 60, '1');
      s += S.arrow([[530, 14], [530, 49]]) + S.line([[530, 85], [530, 112]]);
      s += a.svg + d.svg + c.svg;
      s += S.text(110, 136, 'State box', { anchor: 'middle', size: 13, w: 700 }) + note(110, 156, ['one state; Moore outputs', 'that are 1 in this state']);
      s += S.text(320, 136, 'Decision box', { anchor: 'middle', size: 13, w: 700 }) + note(320, 156, ['tests inputs or status;', 'one exit per result']);
      s += S.text(530, 136, 'Conditional output box', { anchor: 'middle', size: 13, w: 700 }) + note(530, 156, ['on an exit path: Mealy outputs,', '1 only when this path is taken']);
      return s + '</svg>';
    }
    let s = S.open(340, 330, 'The three elements of an ASM chart, one under the other');
    const a = st(80, 30), d = dc(80, 152), c = cd(80, 266);
    s += S.arrow([[80, 6], [80, 30]]) + S.line([[80, 72], [80, 90]]);
    s += S.arrow([[80, 108], [80, d.top[1]]]) + S.line([d.bot, [80, 196]]);
    s += S.arrow([[80, 228], [80, 248]]) + S.line([[80, 284], [80, 304]]);
    s += a.svg + d.svg + c.svg;
    s += S.text(158, 46, 'State box', { size: 13, w: 700 }) + note(158, 64, ['one state; Moore outputs', 'that are 1 in this state'], 'start');
    s += S.text(158, 146, 'Decision box', { size: 13, w: 700 }) + note(158, 164, ['tests inputs or status;', 'one exit per result'], 'start');
    s += S.text(158, 260, 'Conditional output box', { size: 13, w: 700 }) + note(158, 278, ['Mealy outputs, 1 only when', 'this path is taken'], 'start');
    return s + '</svg>';
  }

  /** One ASM block and its timing. */
  function blockTimingSvg(narrow) {
    let blk = S.open(270, 260, 'One ASM block');
    const cx = 110;
    const st = S.asmState(cx, 46, 110, 36, 'S1', ['M']);
    const d = S.asmDecision(cx, 122, 84, 44, 'x');
    const c = S.asmCond(cx, 180, 84, 30, ['C']);
    blk += S.arrow([[cx, 6], [cx, 46]]) + S.line([[cx, 82], d.top]);
    blk += S.arrow([d.bot, [cx, 165]]) + S.arrow([[cx, 195], [cx, 236]]) + S.line([d.r, [210, 122]]) + S.arrow([[210, 122], [210, 236]]);
    blk += lab(cx + 10, 158, '1', 'start') + lab(162, 116, '0');
    blk += S.text(cx, 252, 'to S2', { anchor: 'middle', size: 12, w: 700 }) + S.text(210, 252, 'to S3', { anchor: 'middle', size: 12, w: 700 });
    blk += S.rect(20, 16, 222, 204, { r: 10, fill: 'none', col: 'var(--c-accent)', dash: '6 5', w: 1.4 });
    blk += S.text(236, 31, 'ASM block of S1', { anchor: 'end', size: 11, w: 700, col: 'var(--c-accent)' });
    blk += st.svg + d.svg + c.svg + '</svg>';
    const tim = S.timing({
      W: 390, x0: 64, P: 96, t1: 3.3, top: 24, rowH: 38, size: 12,
      label: 'Timing of the ASM block: the state lasts one clock cycle',
      edges: [1, 2, 3],
      shade: [[1, 2, 'var(--c-accent)']],
      marks: [{ t: 1.5, y: 14, text: 'one block = one cycle', col: 'var(--c-accent)' }],
      rows: [
        { name: 'CLK', kind: 'clk', col: MUT },
        { name: 'state', kind: 'bus', col: 'var(--c-digital)', ch: [[0, 'S0'], [1.05, 'S1'], [2.05, 'S2'], [3.05, '…']] },
        { name: 'x', kind: 'bit', ch: [[0, 0], [1.45, 1], [2.55, 0]] },
        { name: 'M', kind: 'bit', col: 'var(--c-good)', nameCol: 'var(--c-good)', ch: [[0, 0], [1.08, 1], [2.08, 0]] },
        { name: 'C', kind: 'bit', col: 'var(--c-warn)', nameCol: 'var(--c-warn)', ch: [[0, 0], [1.5, 1], [2.08, 0]] },
      ],
    });
    if (!narrow) {
      let s = S.open(670, 260, 'An ASM block and its timing diagram');
      s += nest(blk, 0, 0) + nest(tim, 275, 20);
      return s + '</svg>';
    }
    let s = S.open(360, 480, 'An ASM block and its timing diagram, one under the other');
    s += nest(blk, 45, 0) + nest(tim, 0, 268, 360);
    return s + '</svg>';
  }

  /** The rising-edge detector as two ASM charts. */
  function edgeAsm(kind) {
    const cx = 150;
    if (kind === 'moore') {
      let s = '';
      const lo = S.asmState(cx, 40, 100, 34, 'Low', []);
      const d1 = S.asmDecision(cx, 112, 70, 40, 'x');
      const ri = S.asmState(cx, 164, 100, 34, 'Rise', ['z'], { bold: true, col: 'var(--c-digital)' });
      const d2 = S.asmDecision(cx, 236, 70, 40, 'x');
      const hi = S.asmState(cx, 290, 100, 34, 'High', []);
      const d3 = S.asmDecision(cx, 362, 70, 40, 'x');
      s += S.arrow([[cx, 20], [cx, 40]]) + S.line([[cx, 74], d1.top]) + S.arrow([d1.bot, [cx, 164]]);
      s += S.line([[cx, 198], d2.top]) + S.arrow([d2.bot, [cx, 290]]) + S.line([[cx, 324], d3.top]);
      s += S.line([d1.l, [40, 112]]) + S.line([d2.l, [40, 236]]) + S.line([d3.l, [40, 362], [40, 20], [cx, 20]]);
      s += S.dot(40, 112) + S.dot(40, 236);
      s += S.line([d3.r, [256, 362], [256, 270], [cx, 270]]) + S.dot(cx, 270);
      s += lab(cx + 10, 146, '1', 'start') + lab(100, 105, '0') + lab(cx - 10, 268, '1', 'end') + lab(100, 229, '0') + lab(100, 355, '0') + lab(200, 355, '1');
      return s + lo.svg + d1.svg + ri.svg + d2.svg + hi.svg + d3.svg;
    }
    let s = '';
    const lo = S.asmState(cx, 40, 100, 34, 'Low', []);
    const d1 = S.asmDecision(cx, 112, 70, 40, 'x');
    const c = S.asmCond(cx, 168, 64, 28, ['z'], { bold: true, col: 'var(--c-digital)' });
    const hi = S.asmState(cx, 220, 100, 34, 'High', []);
    const d2 = S.asmDecision(cx, 292, 70, 40, 'x');
    s += S.arrow([[cx, 20], [cx, 40]]) + S.line([[cx, 74], d1.top]) + S.arrow([d1.bot, [cx, 154]]) + S.arrow([[cx, 182], [cx, 220]]);
    s += S.line([[cx, 254], d2.top]);
    s += S.line([d1.l, [40, 112]]) + S.line([d2.l, [40, 292], [40, 20], [cx, 20]]) + S.dot(40, 112);
    s += S.line([d2.r, [256, 292], [256, 198], [cx, 198]]) + S.dot(cx, 198);
    s += lab(cx + 10, 146, '1', 'start') + lab(100, 105, '0') + lab(100, 285, '0') + lab(200, 285, '1');
    return s + lo.svg + d1.svg + c.svg + hi.svg + d2.svg;
  }
  function edgeAsmSvg(narrow) {
    if (!narrow) {
      let s = S.open(640, 400, 'The rising-edge detector as ASM charts: Moore version with three state boxes, Mealy version with two state boxes and a conditional output box');
      s += S.text(160, 12, 'Moore', { anchor: 'middle', size: 13, w: 700, col: MUT }) + S.text(480, 12, 'Mealy', { anchor: 'middle', size: 13, w: 700, col: MUT });
      s += '<g transform="translate(10,0)">' + edgeAsm('moore') + '</g><g transform="translate(330,0)">' + edgeAsm('mealy') + '</g>';
      return s + '</svg>';
    }
    let s = S.open(310, 730, 'The rising-edge detector as ASM charts, Moore above and Mealy below');
    s += S.text(155, 12, 'Moore', { anchor: 'middle', size: 13, w: 700, col: MUT });
    s += edgeAsm('moore');
    s += S.text(155, 412, 'Mealy', { anchor: 'middle', size: 13, w: 700, col: MUT });
    s += '<g transform="translate(0,400)">' + edgeAsm('mealy') + '</g>';
    return s + '</svg>';
  }

  /** The pedestrian crossing controller of the previous lesson as an ASM chart. */
  function crossingAsmSvg() {
    const cx = 150;
    let s = S.open(310, 420, 'ASM chart of the pedestrian crossing controller');
    const go = S.asmState(cx, 40, 110, 34, 'Go', ['G'], { code: '00' });
    const dB = S.asmDecision(cx, 112, 70, 40, 'B');
    const sl = S.asmState(cx, 164, 110, 34, 'Slow', ['Y'], { code: '01' });
    const wk = S.asmState(cx, 236, 110, 34, 'Walk', ['R, W'], { code: '11' });
    const dT = S.asmDecision(cx, 306, 70, 40, 'T');
    const cl = S.asmState(cx, 356, 110, 34, 'Clear', ['R'], { code: '10' });
    s += S.arrow([[cx, 20], [cx, 40]]) + S.line([[cx, 74], dB.top]) + S.arrow([dB.bot, [cx, 164]]) + S.arrow([[cx, 198], [cx, 236]]);
    s += S.line([[cx, 270], dT.top]) + S.arrow([dT.bot, [cx, 356]]);
    s += S.line([dB.l, [40, 112]]) + S.dot(40, 112);
    s += S.line([[cx, 390], [cx, 408], [40, 408], [40, 20], [cx, 20]]);
    s += S.line([dT.r, [270, 306], [270, 214], [cx, 214]]) + S.dot(cx, 214);
    s += lab(cx + 10, 146, '1', 'start') + lab(100, 105, '0') + lab(cx + 10, 340, '1', 'start') + lab(200, 299, '0');
    return s + go.svg + dB.svg + sl.svg + wk.svg + dT.svg + cl.svg + '</svg>';
  }

  /** ASMD chart of the GCD machine (same layout as the asm-chart-runner simulation). */
  function gcdChartSvg() {
    const cx = 150, rx = 330;
    let s = S.open(440, 500, 'ASMD chart of a greatest-common-divisor machine with states Idle, Test and Done');
    const idle = S.asmState(cx, 40, 124, 40, 'Idle', ['Ready'], { code: '100' });
    const dS = S.asmDecision(cx, 120, 104, 48, 'Start');
    const cL = S.asmCond(cx, 180, 168, 40, ['A ← A_{in}', 'B ← B_{in}'], { mono: true });
    const test = S.asmState(cx, 234, 124, 40, 'Test', [], { code: '010' });
    const dE = S.asmDecision(cx, 312, 104, 48, 'A = B');
    const done = S.asmState(rx, 292, 112, 40, 'Done', ['Done'], { code: '001' });
    const dG = S.asmDecision(cx, 388, 104, 48, 'A > B');
    const cA = S.asmCond(rx, 388, 116, 34, ['A ← A − B'], { mono: true });
    const cB = S.asmCond(cx, 456, 116, 34, ['B ← B − A'], { mono: true });
    s += S.arrow([[cx, 22], [cx, 40]]) + S.line([[cx, 80], dS.top]) + S.arrow([dS.bot, [cx, 160]]) + S.line([[cx, 200], [cx, 214]]);
    s += S.line([dS.l, [34, 120], [34, 22], [cx, 22]]);
    s += S.line([[cx, 274], dE.top]) + S.arrow([dE.r, [rx - 56, 312]]) + S.arrow([dE.bot, [cx, 364]]);
    s += S.arrow([dG.r, [rx - 58, 388]]) + S.line([[rx + 58, 388], [404, 388], [404, 214], [cx, 214]]);
    s += S.arrow([dG.bot, [cx, 439]]) + S.line([[cx, 473], [cx, 490], [34, 490], [34, 214], [cx, 214]]);
    s += S.line([[rx + 56, 312], [424, 312], [424, 22], [cx, 22]]);
    s += S.arrow([[cx, 214], [cx, 234]]) + S.dot(cx, 22) + S.dot(cx, 214);
    s += lab(cx - 64, 112, '0') + lab(cx + 10, 156, '1', 'start') + lab(cx + 64, 304, '1') + lab(cx + 10, 348, '0', 'start') + lab(cx + 64, 380, '1') + lab(cx + 10, 424, '0', 'start');
    return s + idle.svg + dS.svg + cL.svg + test.svg + dE.svg + done.svg + dG.svg + cA.svg + cB.svg + '</svg>';
  }

  /** Controller and datapath of the GCD machine. */
  function datapathSvg(narrow) {
    // datapath in its own frame (400 × 290)
    let d = S.open(400, 290, 'Datapath of the GCD machine');
    const mux = (x, y, top, bot, sel) =>
      '<polygon points="' + x + ',' + y + ' ' + (x + 24) + ',' + (y + 12) + ' ' + (x + 24) + ',' + (y + 48) + ' ' + x + ',' + (y + 60) + '" style="fill:var(--c-panel);stroke:var(--c-ink);stroke-width:1.8"/>' +
      S.text(x + 6, y + 19, top, { size: 9.5, w: 600, col: MUT }) + S.text(x + 6, y + 49, bot, { size: 9.5, w: 600, col: MUT }) +
      S.line([[x + 12, y + 6], [x + 12, y - 8]], { w: 1.4 }) + S.text(x + 12, y - 12, sel, { anchor: 'middle', size: 10.5, w: 700, col: 'var(--c-accent)' });
    const box = (x, y, w, h, t, o = {}) => S.rect(x, y, w, h, { r: 5, col: o.col }) + S.text(x + w / 2, y + h / 2 + 4.5, t, { anchor: 'middle', size: 12.5, w: 700, mono: !!o.mono, col: o.tcol });
    // lane A (y 40..100), lane B (y 180..240)
    d += mux(64, 40, '1', '0', 'SubA');
    d += mux(64, 180, '0', '1', 'SubB');
    d += S.arrow([[10, 85], [64, 85]]) + S.text(10, 78, 'A_{in}', { size: 12, w: 700 });
    d += S.arrow([[10, 195], [64, 195]]) + S.text(10, 188, 'B_{in}', { size: 12, w: 700 });
    d += S.arrow([[88, 70], [112, 70]]) + S.arrow([[88, 210], [112, 210]]);
    d += box(112, 54, 58, 32, 'A', { col: 'var(--c-digital)', tcol: 'var(--c-digital)' }) + box(112, 194, 58, 32, 'B', { col: 'var(--c-digital)', tcol: 'var(--c-digital)' });
    d += S.text(141, 102, 'load: LoadAB + SubA', { anchor: 'middle', size: 9.5, w: 600, col: 'var(--c-accent)' });
    d += S.text(141, 242, 'load: LoadAB + SubB', { anchor: 'middle', size: 9.5, w: 600, col: 'var(--c-accent)' });
    // buses
    d += S.line([[170, 70], [200, 70]]) + S.line([[200, 30], [200, 268]]) + S.dot(200, 70);
    d += S.line([[170, 210], [222, 210]]) + S.line([[222, 46], [222, 254]]) + S.dot(222, 210);
    // function blocks
    d += box(250, 18, 78, 40, 'A − B', { mono: true }) + box(250, 120, 78, 46, 'compare') + box(250, 232, 78, 40, 'B − A', { mono: true });
    d += S.arrow([[200, 30], [250, 30]]) + S.arrow([[222, 46], [250, 46]]);
    d += S.arrow([[200, 133], [250, 133]]) + S.arrow([[222, 153], [250, 153]]) + S.dot(200, 133) + S.dot(222, 153);
    d += S.arrow([[222, 244], [250, 244]]) + S.arrow([[200, 260], [250, 260]]) + S.dot(222, 244);
    // feedback of the differences to the multiplexers
    d += S.line([[328, 38], [346, 38], [346, 8], [40, 8], [40, 55]]) + S.arrow([[40, 55], [64, 55]]);
    d += S.line([[328, 252], [346, 252], [346, 282], [40, 282], [40, 225]]) + S.arrow([[40, 225], [64, 225]]);
    // status
    d += S.arrow([[328, 133], [384, 133]]) + S.arrow([[328, 153], [384, 153]]);
    d += S.text(358, 128, 'Eq', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-good)' }) + S.text(358, 148, 'Gt', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-good)' });
    d += '</svg>';
    const ctrl = (x, y, w, h) => {
      let c = S.rect(x, y, w, h, { r: 10, col: 'var(--c-accent)' });
      c += S.text(x + w / 2, y + 26, 'Controller', { anchor: 'middle', size: 14, w: 700 });
      c += S.text(x + w / 2, y + 44, '(the ASM chart)', { anchor: 'middle', size: 11, w: 500, col: MUT });
      c += S.text(x + w / 2, y + 70, 'Idle · Test · Done', { anchor: 'middle', size: 11.5, w: 600, col: 'var(--c-digital)' });
      return c;
    };
    if (!narrow) {
      let s = S.open(680, 326, 'A controller (the ASM chart) driving the datapath of the GCD machine with control signals and reading status signals back');
      s += ctrl(10, 86, 150, 170);
      s += S.arrow([[85, 46], [85, 86]]) + S.text(92, 60, 'Start', { size: 12, w: 700 });
      s += S.arrow([[60, 256], [60, 296]]) + S.arrow([[110, 256], [110, 296]]);
      s += S.text(56, 314, 'Ready', { anchor: 'middle', size: 12, w: 700 }) + S.text(114, 314, 'Done', { anchor: 'middle', size: 12, w: 700 });
      const sig = [['LoadAB', 126], ['SubA', 151], ['SubB', 176]];
      sig.forEach(([n, y]) => { s += S.arrow([[160, y], [262, y]], { col: 'var(--c-accent)' }) + S.text(208, y - 5, n, { anchor: 'middle', size: 11, w: 700, col: 'var(--c-accent)' }); });
      [['Eq', 211], ['Gt', 236]].forEach(([n, y]) => { s += S.arrow([[262, y], [160, y]], { col: 'var(--c-good)' }) + S.text(208, y - 5, n, { anchor: 'middle', size: 11, w: 700, col: 'var(--c-good)' }); });
      s += S.rect(262, 22, 412, 298, { r: 10, fill: 'none', col: 'var(--c-line)' });
      s += S.text(668, 14, 'Datapath', { anchor: 'end', size: 12, w: 700, col: MUT });
      s += nest(d, 270, 30);
      return s + '</svg>';
    }
    let s = S.open(360, 414, 'Controller and datapath of the GCD machine, one under the other');
    s += ctrl(80, 8, 200, 92);
    s += S.text(14, 40, 'Start →', { size: 12, w: 700 });
    s += S.text(300, 36, '→ Ready', { size: 11.5, w: 700 }) + S.text(300, 56, '→ Done', { size: 11.5, w: 700 });
    [['LoadAB', 110], ['SubA', 160], ['SubB', 210]].forEach(([n, x]) => { s += S.arrow([[x, 100], [x, 142]], { col: 'var(--c-accent)' }) + S.text(x + 4, 124, n, { size: 10.5, w: 700, col: 'var(--c-accent)' }); });
    [['Eq', 250], ['Gt', 274]].forEach(([n, x]) => { s += S.arrow([[x, 142], [x, 100]], { col: 'var(--c-good)' }) + S.text(x + 3, 124, n, { size: 10.5, w: 700, col: 'var(--c-good)' }); });
    s += S.rect(4, 142, 352, 268, { r: 10, fill: 'none', col: 'var(--c-line)' });
    s += nest(d, 8, 150, 344);
    return s + '</svg>';
  }

  /** One-hot controller of the GCD machine. */
  function oneHotSvg(narrow) {
    let s = '';
    const inLab = (p, t) => S.line([[p[0] - 16, p[1]], p], { w: 1.5 }) + S.text(p[0] - 19, p[1] + 4, t, { anchor: 'end', size: 11, w: 700, col: 'var(--c-digital)' });
    const wire = (a, b) => S.line([a, [F.f1((a[0] + b[0]) / 2), a[1]], [F.f1((a[0] + b[0]) / 2), b[1]], b]);
    const ffBlock = (x, y, name, rst) => {
      const f = S.ff(x, y, 54, 58, ['D'], { name: name + ' FF' });
      let t = f.svg + S.line([[f.clk[0] - 14, f.clk[1]], f.clk], { w: 1.4 });
      t += S.line([f.q, [f.q[0] + 30, f.q[1]]]) + S.text(f.q[0] + 34, f.q[1] + 4, name, { size: 12, w: 700, col: 'var(--c-digital)' });
      t += S.text(x + 27, y + 72, 'reset → ' + rst, { anchor: 'middle', size: 10, w: 600, col: MUT });
      return { svg: t, f };
    };
    // Idle: D = Idle·~Start + Done
    const a1 = S.gate('AND', 110, 24, 40, 52);
    const o1 = S.gate('OR', 190, 52, 40, 52);
    const fI = ffBlock(270, F.f1(o1.out[1] - 58 / 3), 'Idle', '1');
    s += a1.svg + inLab(a1.ins[0], 'Idle') + inLab(a1.ins[1], '~{Start}');
    s += S.line([a1.out, [170, a1.out[1]], [170, o1.ins[0][1]], o1.ins[0]]);
    s += S.line([[150, o1.ins[1][1]], o1.ins[1]]) + S.text(146, o1.ins[1][1] + 4, 'Done', { anchor: 'end', size: 11, w: 700, col: 'var(--c-digital)' });
    s += o1.svg + wire(o1.out, fI.f.ins[0]) + fI.svg;
    // Test: D = Idle·Start + Test·~Eq
    const a2 = S.gate('AND', 110, 136, 40, 52);
    const a3 = S.gate('AND', 110, 200, 40, 52);
    const o2 = S.gate('OR', 190, 170, 40, 52);
    const fT = ffBlock(270, F.f1(o2.out[1] - 58 / 3), 'Test', '0');
    s += a2.svg + inLab(a2.ins[0], 'Idle') + inLab(a2.ins[1], 'Start');
    s += a3.svg + inLab(a3.ins[0], 'Test') + inLab(a3.ins[1], '~{Eq}');
    s += S.line([a2.out, [170, a2.out[1]], [170, o2.ins[0][1]], o2.ins[0]]) + S.line([a3.out, [170, a3.out[1]], [170, o2.ins[1][1]], o2.ins[1]]);
    s += S.dot(160, a2.out[1]) + S.line([[160, a2.out[1]], [160, 130], [186, 130]]) + S.arrow([[186, 130], [200, 130]], { head: 6 }) + S.text(204, 134, 'LoadAB', { size: 11, w: 700, col: 'var(--c-accent)' });
    s += o2.svg + wire(o2.out, fT.f.ins[0]) + fT.svg;
    // Done: D = Test·Eq
    const a4 = S.gate('AND', 110, 290, 40, 52);
    const fD = ffBlock(270, F.f1(a4.out[1] - 58 / 3), 'Done', '0');
    s += a4.svg + inLab(a4.ins[0], 'Test') + inLab(a4.ins[1], 'Eq');
    s += wire(a4.out, fD.f.ins[0]) + fD.svg;
    const circ = s;
    s = '';
    // outputs
    const a5 = S.gate('AND', 480, 140, 42, 68, { inputs: 3 });
    const a6 = S.gate('AND', 480, 240, 42, 68, { inputs: 3 });
    s += S.text(540, 22, 'Outputs', { anchor: 'middle', size: 12, w: 700, col: MUT });
    s += S.text(470, 52, 'Ready = Idle', { size: 11.5, w: 700, col: 'var(--c-accent)' }) + S.text(470, 72, 'Done = Done', { size: 11.5, w: 700, col: 'var(--c-accent)' });
    s += S.text(470, 96, 'LoadAB = Idle·Start', { size: 11.5, w: 700, col: 'var(--c-accent)' });
    s += a5.svg + inLab(a5.ins[0], 'Test') + inLab(a5.ins[1], '~{Eq}') + inLab(a5.ins[2], 'Gt') + S.arrow([a5.out, [560, a5.out[1]]], { head: 6 }) + S.text(564, a5.out[1] + 4, 'SubA', { size: 11.5, w: 700, col: 'var(--c-accent)' });
    s += a6.svg + inLab(a6.ins[0], 'Test') + inLab(a6.ins[1], '~{Eq}') + inLab(a6.ins[2], '~{Gt}') + S.arrow([a6.out, [560, a6.out[1]]], { head: 6 }) + S.text(564, a6.out[1] + 4, 'SubB', { size: 11.5, w: 700, col: 'var(--c-accent)' });
    const label = 'One-hot implementation of the GCD controller: three D flip-flops with AND and OR gates';
    if (!narrow) return S.open(620, 376, label) + circ + s + '</svg>';
    return S.open(350, 690, label) + '<g transform="translate(-60,0)">' + circ + '</g><g transform="translate(-370,370)">' + s + '</g></svg>';
  }

  const VERILOG = `module gcd (
  input  wire       clk, reset, start,
  input  wire [5:0] a_in, b_in,
  output wire       ready, done,
  output reg  [5:0] a, b
);
  localparam IDLE = 2'd0, TEST = 2'd1, DONE = 2'd2;
  reg [1:0] state;

  assign ready = (state == IDLE);       // Moore outputs: state boxes
  assign done  = (state == DONE);

  always @(posedge clk) begin           // one ASM block per clock cycle
    if (reset) state <= IDLE;
    else case (state)
      IDLE: if (start) begin             // decision box
              a <= a_in;  b <= b_in;     // conditional box (LoadAB)
              state <= TEST;
            end
      TEST: if (a == b)     state <= DONE;
            else if (a > b) a <= a - b;  // conditional box (SubA)
            else            b <= b - a;  // conditional box (SubB)
      default: state <= IDLE;            // DONE (and any unused code)
    endcase
  end
endmodule`;

  EL.lesson({
    id: 'asm-charts',
    subcategory: 'state-machines',
    title: 'ASM charts',
    summary: 'Algorithmic state machine charts: state, decision and conditional output boxes, why one ASM block is one clock cycle, Moore and Mealy outputs on a chart, translating between state diagrams and ASM charts, ASMD charts with register transfers that drive a datapath, and a one-hot implementation built box by box.',
    level: 'intermediate',
    minutes: 50,
    objectives: [
      'Name the three elements of an ASM chart and say what each one means',
      'Explain why one ASM block takes exactly one clock cycle and read the timing of a chart',
      'Show Moore and Mealy outputs on an ASM chart and translate between ASM charts and state diagrams',
      'Read an ASMD chart with register transfers and explain how the controller and the datapath work together',
      'Implement an ASM chart with one flip-flop per state, box by box',
    ],
    references: [
      { book: 'brown', where: 'Chapter 6, section 6.10 Algorithmic State Machine (ASM) Charts; Chapter 7, section 7.3 A Bit-Counting Circuit (ASMD charts)' },
      { book: 'mano', where: 'Chapter 4, section 4-6 State-Machine Diagrams and Applications' },
      { book: 'hwang', where: 'Chapter 7, section 7.2 State Diagrams; Chapter 10, sections Constructing the Control Unit, Generating Status Signals and ASM Charts and State Action Tables' },
    ],
    tags: ['ASM chart', 'ASMD chart', 'algorithmic state machine', 'datapath', 'controller', 'register transfer', 'one-hot'],
    blocks: [
      {
        type: 'text',
        md:
          'State diagrams are perfect for a handful of states and one or two inputs. Real controllers test many inputs, but usually only one or two of them in each state, and they do things to registers: “load A”, “subtract B from A”, “count up”. Writing every input combination on every arrow becomes unreadable.\n\n' +
          'An [[ASM chart|ASM chart]] (algorithmic state machine chart) describes the same machine as a **flowchart**: one box per state, diamonds for the tests, and the actions written where they happen. It reads like an algorithm — but with one strict rule about timing that makes it a precise hardware description.',
      },
      { type: 'text', md: '## Three kinds of box' },
      {
        type: 'figure',
        svg: elementsSvg(false),
        svgNarrow: elementsSvg(true),
        caption: 'The elements of an ASM chart. The state name is written outside the state box at the top left, its code at the top right.',
      },
      {
        type: 'text',
        md:
          '* A [[State box|state box]] (rectangle) is one state. Inside it are the outputs that are 1 while the machine is in that state — **Moore outputs**. Outputs not written are 0.\n' +
          '* A [[Decision box|decision box]] (diamond) tests an input or a status signal and has one exit for each result, usually 1 and 0. Several decision boxes may follow each other to test several conditions.\n' +
          '* A [[Conditional output box|conditional output box]] (rounded ends) sits on an exit path of a decision box. Its outputs are 1 only when the machine is in that state **and** the conditions lead along that path — **Mealy outputs**.',
      },
      { type: 'text', md: '## One ASM block = one clock cycle' },
      {
        type: 'text',
        md:
          'An [[ASM block|ASM block]] is one state box plus every decision and conditional output box you can reach from it before arriving at the next state box. The rule that turns a flowchart into hardware:\n\n' +
          '> **Everything inside one ASM block happens in the same clock cycle.**\n\n' +
          'The decision boxes are not steps executed one after another — they are combinational logic that looks at the inputs all the time during the cycle. The exit path the inputs select when the clock edge comes decides the next state. The diamonds take no time of their own.',
      },
      {
        type: 'figure',
        svg: blockTimingSvg(false),
        svgNarrow: blockTimingSvg(true),
        caption: 'One ASM block and its timing. The Moore output M is 1 for the whole cycle spent in S1. The conditional output C follows x during that cycle: it switches on when x rises, before any clock edge. At the edge that ends the block x = 1, so the next state is S2.',
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'An ASM block containing three decision boxes in a row needs three clock cycles to be completed.',
          answer: false,
          explain: 'All decision boxes of a block are evaluated together by combinational logic in **one** clock cycle. Only the step from one state box to the next takes a clock edge.',
        },
      },
      { type: 'text', md: '## From state diagram to ASM chart' },
      {
        type: 'text',
        md:
          'Converting a state diagram is mechanical:\n\n' +
          '1. Every state becomes a state box, with its Moore outputs written inside.\n' +
          '2. The arrows leaving a state become a tree of decision boxes that sorts the input combinations into the exits.\n' +
          '3. A Mealy output written on an arrow becomes a conditional output box on that exit path.\n' +
          '4. Each exit path ends at the state box of the target state.\n\n' +
          'Here is the rising-edge detector from the first lesson both ways. The Moore chart needs the extra state box *Rise* to hold the output; the Mealy chart puts z in a conditional box on the path Low → High.',
      },
      {
        type: 'figure',
        svg: edgeAsmSvg(false),
        svgNarrow: edgeAsmSvg(true),
        caption: 'The rising-edge detector as ASM charts. Moore: z is written in the state box Rise. Mealy: z is in a conditional output box, so it is 1 in state Low while x = 1.',
      },
      {
        type: 'example',
        title: 'The crossing controller as an ASM chart',
        problem: 'Draw the pedestrian crossing controller of the previous lesson (states Go, Slow, Walk, Clear; inputs B and T; outputs G, Y, R, W) as an ASM chart, with the Gray codes chosen there.',
        steps: [
          'Four state boxes: Go with G, Slow with Y, Walk with R and W, Clear with R. Codes 00, 01, 11, 10 go at the top right.',
          'Go tests only B: one decision box. Exit 0 returns to Go, exit 1 goes to Slow.',
          'Slow has no condition: its only exit goes straight to Walk. The same for Clear → Go.',
          'Walk tests only T: exit 0 returns to Walk, exit 1 goes to Clear.',
          'All outputs belong to states, so there are no conditional output boxes — a Moore machine.',
        ],
        answer: 'The chart below. Notice how little there is to write: each state tests only the one input it cares about, where the state diagram would need every combination of B and T on every arrow for a complete specification.',
      },
      {
        type: 'figure',
        svg: crossingAsmSvg(),
        caption: 'ASM chart of the pedestrian crossing controller. State boxes carry the Moore outputs; the two decision boxes test the button B and the walk timer T.',
      },
      { type: 'text', md: '## ASMD charts: a controller with a datapath' },
      {
        type: 'text',
        md:
          'Many digital systems are split into two parts. The [[Datapath|datapath]] holds the data in [[Register|registers]] and processes it with adders, comparators and multiplexers. The **controller** is a state machine that decides, cycle by cycle, what the datapath does. It sends **control signals** (load this register, select that input) and receives **status signals** (are the two numbers equal?).\n\n' +
          'An **ASMD chart** (ASM with datapath) writes the actions as **register transfers** such as $A \\leftarrow A - B$ instead of control-signal names. A register transfer in a box means: *at the clock edge that ends this ASM block, load A with A − B*. Until that edge, A keeps its old value — so every decision in the same block still sees the old A.',
      },
      {
        type: 'text',
        md:
          '**Example: greatest common divisor.** If two positive whole numbers differ, subtracting the smaller from the larger does not change their greatest common divisor. Repeat until they are equal — that value is the GCD. A machine with three states does it:\n\n' +
          '* **Idle** — output *Ready*. When *Start* = 1, load $A \\leftarrow A_{in}$ and $B \\leftarrow B_{in}$ and go to Test.\n' +
          '* **Test** — if $A = B$, go to Done. Otherwise subtract: $A \\leftarrow A - B$ if $A > B$, else $B \\leftarrow B - A$, and stay in Test.\n' +
          '* **Done** — output *Done* for one cycle, then back to Idle. The result is in A (and in B).',
      },
      {
        type: 'figure',
        svg: gcdChartSvg(),
        caption: 'ASMD chart of the GCD machine. The register transfers are written in conditional boxes because they depend on Start or on the comparison. The codes are one-hot: one bit per state.',
      },
      {
        type: 'figure',
        svg: datapathSvg(false),
        svgNarrow: datapathSvg(true),
        caption: 'The controller drives the datapath with the control signals LoadAB, SubA and SubB and reads the status signals Eq (A = B) and Gt (A > B). Each register loads either the external input or the difference, chosen by a multiplexer.',
      },
      {
        type: 'sim',
        id: 'asm-chart-runner',
        params: { a: 12, b: 18 },
        caption: 'The GCD ASMD chart running. The token walks one ASM block per clock cycle, the conditional output boxes it passes light up, and the registers change at the edge that ends the block. Beside the chart: the datapath with its comparator, and the three one-hot flip-flops of the controller.',
      },
      {
        type: 'example',
        title: 'GCD of 12 and 18, cycle by cycle',
        problem: 'The machine is in Idle and Start = 1 with $A_{in} = 12$, $B_{in} = 18$. List the state and the register values in every cycle until Done.',
        steps: [
          'Cycle 1, **Idle**: Start = 1, so the LoadAB path is taken. At the edge: A = 12, B = 18, next state Test.',
          'Cycle 2, **Test**: A = 12, B = 18. A ≠ B and A < B, so the path through B ← B − A is taken. At the edge: B = 6.',
          'Cycle 3, **Test**: A = 12, B = 6. A > B, so A ← A − B. At the edge: A = 6.',
          'Cycle 4, **Test**: A = 6, B = 6. A = B, so the next state is Done; no register changes.',
          'Cycle 5, **Done**: output Done = 1. At the edge the machine returns to Idle.',
        ],
        answer: 'GCD(12, 18) = 6, found after three cycles in Test (five cycles from Idle to Done).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The GCD machine starts with A = 21 and B = 6. How many clock cycles does it spend in state Test?',
          answer: 5,
          tolerance: 0,
          explain: 'Test cycles: (21, 6) → A = 15; (15, 6) → A = 9; (9, 6) → A = 3; (3, 6) → B = 3; (3, 3) → Done. That is **5** cycles, and the GCD is 3.',
        },
      },
      { type: 'text', md: '## One-hot implementation, box by box' },
      {
        type: 'text',
        md:
          'An ASM chart can be turned into gates without any state table at all if you give the controller **one flip-flop per state** — exactly one flip-flop is 1 at any time (a [[One-hot encoding|one-hot]] code; see [state assignment](#lesson-state-minimisation) for the trade-offs). Then each element of the chart has its own piece of hardware:\n\n' +
          '* **State box** → one D flip-flop. Its Q output *is* the state signal, and its Moore outputs are wired directly to it.\n' +
          '* **Decision box** → splits a path into two: an AND gate with the condition and an AND gate with its complement.\n' +
          '* **Paths joining** before a state box → an OR gate in front of that flip-flop’s D input.\n' +
          '* **Conditional output box** → the signal of the path that passes through it: an AND of the state and all conditions on the way.\n\n' +
          'So the D input of each flip-flop is the OR of all paths that **enter** its state box:',
      },
      {
        type: 'formula',
        tex: R`D_{Idle} = Idle\cdot\overline{Start} + Done \qquad D_{Test} = Idle\cdot Start + Test\cdot\overline{Eq} \qquad D_{Done} = Test\cdot Eq`,
        caption: 'One-hot next-state equations of the GCD controller, read straight off the chart',
        where: [
          ['Idle, Test, Done', 'outputs of the three state flip-flops (exactly one is 1)'],
          ['Start', 'external input'],
          ['Eq, Gt', 'status signals from the comparator: A = B and A > B'],
        ],
      },
      {
        type: 'formula',
        tex: R`LoadAB = Idle\cdot Start \qquad SubA = Test\cdot\overline{Eq}\cdot Gt \qquad SubB = Test\cdot\overline{Eq}\cdot\overline{Gt}`,
        caption: 'Control signals from the conditional output boxes; Ready = Idle and Done = Done come from the state boxes',
      },
      {
        type: 'figure',
        svg: oneHotSvg(false),
        svgNarrow: oneHotSvg(true),
        caption: 'The GCD controller built one-hot: one D flip-flop per state box, AND gates for the decision paths, OR gates where paths join. At reset the Idle flip-flop is set and the others are cleared. Signal names at gate inputs stand for wires to the flip-flop outputs and status signals.',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Why FPGA tools like one-hot',
        md: 'One-hot costs more flip-flops — 3 instead of 2 here, 20 instead of 5 for a 20-state controller — but the logic in front of each flip-flop is small and fast, and adding a state never forces you to redesign the others. An [[FPGA]] has a flip-flop after every small lookup table, so flip-flops are cheap there, and synthesis tools often choose one-hot codes for state machines on their own.',
      },
      {
        type: 'text',
        md: 'In a hardware description language the ASM chart translates almost line by line: one `case` branch per ASM block, an `if` for every decision box, and register assignments for the conditional boxes. All assignments in the clocked block take effect together at the clock edge — the same rule as for an ASM block.',
      },
      {
        type: 'code',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            'use ieee.numeric_std.all;\n' +
            '\n' +
            'entity gcd is\n' +
            '  port (\n' +
            '    clk, reset, start : in  std_logic;\n' +
            '    a_in, b_in        : in  unsigned(5 downto 0);\n' +
            '    ready, done       : out std_logic;\n' +
            '    a, b              : out unsigned(5 downto 0)\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of gcd is\n' +
            '  type state_t is (S_IDLE, S_TEST, S_DONE);\n' +
            '  signal state  : state_t := S_IDLE;\n' +
            '  signal ra, rb : unsigned(5 downto 0);\n' +
            'begin\n' +
            '  ready <= \'1\' when state = S_IDLE else \'0\';  -- Moore outputs:\n' +
            '  done  <= \'1\' when state = S_DONE else \'0\';  -- state boxes\n' +
            '  a <= ra;\n' +
            '  b <= rb;\n' +
            '\n' +
            '  process (clk)              -- one ASM block per clock cycle\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      if reset = \'1\' then\n' +
            '        state <= S_IDLE;\n' +
            '      else\n' +
            '        case state is\n' +
            '          when S_IDLE =>\n' +
            '            if start = \'1\' then          -- decision box\n' +
            '              ra <= a_in;  rb <= b_in;   -- conditional box (LoadAB)\n' +
            '              state <= S_TEST;\n' +
            '            end if;\n' +
            '          when S_TEST =>\n' +
            '            if ra = rb then\n' +
            '              state <= S_DONE;\n' +
            '            elsif ra > rb then\n' +
            '              ra <= ra - rb;             -- conditional box (SubA)\n' +
            '            else\n' +
            '              rb <= rb - ra;             -- conditional box (SubB)\n' +
            '            end if;\n' +
            '          when S_DONE =>\n' +
            '            state <= S_IDLE;\n' +
            '        end case;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            'end architecture;' },
          { lang: 'verilog', code: VERILOG },
        ],
        caption: 'The GCD machine in Verilog. Compare each branch of the case statement with an ASM block of the chart.',
      },
      {
        type: 'compare',
        items: [
          { title: 'State diagram', md: '* Compact for few states and inputs\n* Every arrow lists its input combination\n* Shows the structure (loops, rings) at a glance\n* Outputs only as state or arrow labels' },
          { title: 'ASM chart', md: '* Scales to many inputs: each state tests only what it needs\n* Reads like the algorithm the hardware performs\n* Exact timing: one ASM block = one clock cycle\n* ASMD form shows register transfers for a datapath' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          'ASM charts use **state boxes** (Moore outputs), **decision boxes** (tests) and **conditional output boxes** (Mealy outputs on a path).',
          'An **ASM block** = one state box plus everything reachable before the next state box. All of it happens in **one clock cycle**; the exit path at the clock edge picks the next state.',
          'State diagram → ASM chart: states → state boxes, arrows → decision trees, outputs on arrows → conditional boxes.',
          R`An **ASMD chart** writes register transfers such as $A \leftarrow A - B$. They take effect at the edge that ends the block, so decisions in the same block still see the old values. The controller drives the **datapath** with control signals and reads its status signals.`,
          'One-hot, box by box: one D flip-flop per state box; the D input is the OR of all paths entering the box; each path is an AND of the source state and the conditions on it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Where are the Moore outputs of a state written in an ASM chart?',
        choices: ['Inside its state box', 'In a decision box', 'In a conditional output box', 'On the arrows leaving the state'],
        answer: 0,
        explain: 'Moore outputs depend only on the state, so they belong in the **state box**. Conditional output boxes hold the Mealy outputs.',
      },
      {
        type: 'mcq',
        q: 'What does a conditional output box mean?',
        choices: [
          'Its outputs are 1 only in that state and only when the path through the box is taken',
          'Its outputs are 1 during the next clock cycle',
          'Its outputs are 1 whenever the input tested before it is 1, in any state',
          'It adds one clock cycle of delay to the path',
        ],
        answer: 0,
        explain: 'A conditional output depends on the state **and** the conditions on the path — a Mealy output. It takes no extra clock cycle.',
      },
      {
        type: 'tf',
        q: 'A register transfer A ← A − B written in an ASM block changes A at the clock edge that ends the block, not at the moment the box is reached.',
        answer: true,
        explain: 'All register transfers of a block happen together at the edge that ends it. Decisions in the same block therefore use the old value of A.',
      },
      {
        type: 'numeric',
        q: 'The GCD machine of the lesson loads A = 15 and B = 9. How many clock cycles does it spend in state Test?',
        answer: 4,
        tolerance: 0,
        explain: '(15, 9) → A = 6; (6, 9) → B = 3; (6, 3) → A = 3; (3, 3) → Done: **4** cycles, GCD = 3.',
      },
      {
        type: 'mcq',
        q: 'The GCD machine is in Test with A = 9 and B = 6. What happens at the next clock edge?',
        choices: ['A becomes 3 and the machine stays in Test', 'B becomes 3 and the machine stays in Test', 'The machine goes to Done', 'A becomes 3 and the machine goes to Done'],
        answer: 0,
        explain: 'A ≠ B and A > B, so the path through A ← A − B is taken: A = 9 − 6 = **3**, and the path leads back to Test. Equality is tested again in the next cycle.',
      },
      {
        type: 'match',
        q: 'Match each ASM chart element with its hardware in a one-hot implementation.',
        pairs: [
          ['State box', 'One D flip-flop'],
          ['Decision box', 'Two AND gates: one with the condition, one with its complement'],
          ['Paths joining before a state box', 'An OR gate at that flip-flop’s D input'],
          ['Conditional output box', 'AND of the state and the conditions on its path'],
        ],
        explain: 'This is why one-hot designs can be built straight from the chart without a state table.',
      },
      {
        type: 'numeric',
        q: 'A controller’s ASM chart has 9 state boxes. How many flip-flops does a one-hot implementation use?',
        answer: 9,
        tolerance: 0,
        explain: 'One flip-flop per state box: **9**. A binary code would need only 4, but more complex next-state logic.',
      },
      {
        type: 'multi',
        q: 'Which statements about controllers and datapaths are true? Select all that apply.',
        choices: [
          'The controller sends control signals such as “load register A” to the datapath',
          'The datapath sends status signals such as A = B back to the controller',
          'The datapath decides which state the controller goes to next',
          'Registers, adders and comparators belong to the datapath',
        ],
        answer: [0, 1, 3],
        explain: 'The datapath only reports status; the **controller** chooses the next state using those status signals.',
      },
      {
        type: 'order',
        q: 'Put the events of one clock cycle of an ASM chart in order.',
        items: [
          'A clock edge makes a new state box the present state',
          'The decision boxes select an exit path from the current inputs and status',
          'The conditional outputs on that path become 1',
          'At the next clock edge the register transfers happen and the next state is loaded',
        ],
        explain: 'Within the cycle everything is combinational; the edges at the start and end are the only moments when state and registers change.',
      },
      { type: 'gen', exercise: 'asm-chart-trace' },
    ],
  });
})();
