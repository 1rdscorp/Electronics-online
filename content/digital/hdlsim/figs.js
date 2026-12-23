/* Digital → HDL & FPGA design — figures of the testbenches lesson (EL.hdlsimFigs).
 *
 * Built on EL.hdlKit.svg (content/digital/hdl/kit.js), so they share the look of the other HDL lessons.
 * Every waveform, value and console line in these figures is produced by the site's own simulator (EL.hdl):
 * the builder runs the example or the listing and draws what came out, so a figure cannot disagree with the
 * simulator block beside it. The listings of the lesson are fragments; the complete testbenches around them
 * are the SRC texts below (the statements of the listings are in them unchanged).
 *
 * Each builder returns an SVG string and is memoized. They run the simulator, so the lesson calls them when it
 * is shown (through a getter on the figure block), not while the site loads.
 *
 *   F.flow()             board against simulator: one LED against every signal (counter4 example)
 *   F.structure(narrow)  the parts of a testbench around the DUT
 *   F.events()           the event list of the dff example and the delta cycles of one instant
 *   F.clock()            the clock-and-reset listing as waveforms, and the clock that never starts
 *   F.timing(narrow)     where the dff testbench drives and checks, against the clock edges
 *   F.reading()          how a waveform viewer draws values; cursor and radix on a piece of counter4
 *   F.check()            expected against actual: the check listing with a correct and a faulty adder
 *   F.adder()            the 4-bit adder of the worked example with its input widths
 *   F.growth()           2^n vectors against input bits, with the two adders of the worked example
 *   F.vectors()          exhaustive, directed and random vectors on the 16 × 16 input pairs of the adder
 *   F.debug()            from the first FAIL line back to the cause, on a counter that ignores its enable
 */
(function () {
  'use strict';
  const EL = window.EL;
  const H = EL.hdl;
  const S = EL.hdlKit.svg;
  const C = S.C;
  const F = (EL.hdlsimFigs = {});
  const n1 = (v) => Math.round(v * 10) / 10;

  /* ------------------------------------------------------------------ the listings as complete testbenches */
  const VHDL_HEAD = 'library ieee;\nuse ieee.std_logic_1164.all;\nuse ieee.numeric_std.all;\n\n';
  const SRC = {
    // "A clock and a reset"
    clk: VHDL_HEAD + `entity tb is
end entity tb;

architecture sim of tb is
  signal clk   : std_logic := '0';  -- start known!
  signal rst_n : std_logic := '0';  -- reset active
begin
  clk   <= not clk after 5 ns;      -- 10 ns period
  rst_n <= '1' after 22 ns;         -- release reset, away from a clock edge
end architecture sim;
`,
    // "Testbenches that check themselves": a 4-bit adder, and the same adder with a carry that is always 1
    addVhdl: (bug) => VHDL_HEAD + `entity add4 is
  port (a, b : in std_logic_vector(3 downto 0); sum : out std_logic_vector(3 downto 0));
end entity add4;

architecture rtl of add4 is
begin
  sum <= std_logic_vector(unsigned(a) + unsigned(b)${bug ? ' + 1' : ''});
end architecture rtl;
`,
    checkVhdl: VHDL_HEAD + `entity tb is
end entity tb;

architecture sim of tb is
  signal a, b, sum : std_logic_vector(3 downto 0);
begin
  dut: entity work.add4 port map (a => a, b => b, sum => sum);

  process
    variable errors : integer := 0;
  begin
    a <= "0010"; b <= "0100";
    wait for 10 ns;                -- let it settle
    assert sum = "0110"
      report "FAIL: 2 + 4 should give 6"
      severity error;
    if sum /= "0110" then errors := errors + 1; end if;
    report "Done: " & integer'image(errors) & " errors";
    wait;
  end process;
end architecture sim;
`,
    addVlog: (bug) => `module add4 (input [3:0] a, input [3:0] b, output [3:0] sum);
  assign sum = a + b${bug ? " + 4'd1" : ''};
endmodule
`,
    checkVlog: `\`timescale 1ns/1ps
module tb;
  reg  [3:0] a, b;
  wire [3:0] sum;
  integer errors = 0;

  add4 dut (.a(a), .b(b), .sum(sum));

  initial begin
    a = 4'd2; b = 4'd4;
    #10;                           // let it settle
    if (sum !== 4'd6) begin
      $display("FAIL at %0d ns: 2 + 4 gave %0d",
               $time, sum);
      errors = errors + 1;
    end
    $display("Done: %0d errors", errors);
    $finish;
  end
endmodule
`,
    // "How much testing is enough?": the two pseudo-random listings, 200 vectors each (the Verilog listing's count)
    randVhdl: VHDL_HEAD + `entity tb is
end entity tb;

architecture sim of tb is
  signal a, b : std_logic_vector(3 downto 0);
begin
  process
    variable lfsr : std_logic_vector(15 downto 0)
      := x"ACE1";                              -- the seed
  begin
    for i in 1 to 200 loop
      lfsr := lfsr(14 downto 0)
              & (lfsr(15) xor lfsr(13) xor lfsr(12) xor lfsr(10));
      a <= lfsr(3 downto 0);
      b <= lfsr(7 downto 4);
      wait for 10 ns;
    end loop;
    wait;
  end process;
end architecture sim;
`,
    // "Debugging by reading waveforms": the design of the counter4 example with its enable forgotten; it is run
    // with the testbench of that example
    noEnable: VHDL_HEAD + `entity counter4 is
  port (
    clk, rst, en : in  std_logic;
    count        : out std_logic_vector(3 downto 0)
  );
end entity counter4;

architecture rtl of counter4 is
  signal cnt : unsigned(3 downto 0);
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        cnt <= (others => '0');
      else
        cnt <= cnt + 1;   -- the bug: en is never tested
      end if;
    end if;
  end process;

  count <= std_logic_vector(cnt);
end architecture rtl;
`,
    randVlog: `\`timescale 1ns/1ps
module tb;
  reg [3:0] a, b;
  integer seed = 1;       // the same order every run

  initial begin
    repeat (200) begin
      {a, b} = $random(seed);  // keeps the low 8 bits
      #10;
    end
    $finish;
  end
endmodule
`,
  };
  F.SRC = SRC;

  /* ------------------------------------------------------------------ running the simulator */
  const runs = {};
  /**
   * Run files [{name, text}] for ns nanoseconds (once per key). Returns {lang, end (ns), msgs: [{t (ns), text, fail}],
   * sig(name), steps: [{t (ns), ups: [{n (delta), name}], runs: [process names]}] (with traced = true)}.
   */
  function run(key, files, lang, ns, traced) {
    if (runs[key]) return runs[key];
    const steps = [];
    let pend = [];
    const trace = !traced ? null : (e) => {
      if (e.type === 'time') { steps.push({ t: e.t / 1000, ups: pend, runs: [] }); pend = []; }
      else if (e.type === 'run') steps[steps.length - 1].runs.push(String(e.p.name || ''));
      else {
        // the updates that open a new time step are reported just before that step
        const list = e.updates.map((u) => ({ n: e.n, name: u.sig ? u.sig.name : '' }));
        if (e.n === 0) pend = pend.concat(list);
        else if (steps.length) steps[steps.length - 1].ups.push(...list);
      }
    };
    const b = H.run(files, lang, { limit: ns * 1000, trace });
    if (!b.ok) throw new Error('figure ' + key + ': ' + b.errors.map((e) => e.message).join('; '));
    if (b.run.error) throw new Error('figure ' + key + ': ' + b.run.error.message);
    const sigs = {};
    b.model.sigs.forEach((s) => { if (s.ht && !(s.name in sigs)) sigs[s.name] = s; });
    return (runs[key] = {
      lang,
      end: b.run.endTime / 1000,
      msgs: b.run.messages.map((m) => ({ t: m.t / 1000, text: m.text, fail: !!m.fail })),
      sig: (name) => { if (!sigs[name]) throw new Error('figure ' + key + ': no signal ' + name); return sigs[name]; },
      steps,
    });
  }
  /** An example of the simulator's library (VHDL version), traced. */
  const example = (id) => {
    const ex = H.example(id);
    return run('example-' + id, [{ name: 'design', text: ex.vhdl.design }, { name: 'tb', text: ex.vhdl.tb }], 'vhdl', ex.time, true);
  };
  /** Text of a signal at time t (ns) in a radix (bin, hex, unsigned, signed). */
  const at = (r, name, t, radix) => H.textAt(r.sig(name), Math.round(t * 1000), radix || 'unsigned', r.lang);
  /** Level of a one-bit signal at t: 0, 1, 'z' or 'x' (unknown). */
  const level = (v) => (v === '1' ? 1 : v === '0' ? 0 : /^z$/i.test(v) ? 'z' : 'x');
  /** The history of a signal as waveform changes [[t (ns), v]]: bits 0, 1, 'z', 'x'; vectors a text, null = unknown. */
  const hist = (r, name, radix) => {
    const s = r.sig(name);
    const bit = !s.isNum && s.width === 1;
    return s.ht.map((t) => {
      const v = H.textAt(s, t, radix || 'unsigned', r.lang);
      if (bit) return [t / 1000, level(v)];
      return [t / 1000, !s.isNum && H.numAt(s, t) == null ? null : v.replace('-', '−')];
    });
  };
  /** Times (ns) at which a one-bit signal goes from 0 to 1. */
  const rises = (r, name) => {
    const ch = hist(r, name);
    return ch.filter((c, i) => i > 0 && c[1] === 1 && ch[i - 1][1] === 0).map((c) => c[0]);
  };

  /* ------------------------------------------------------------------ drawing helpers */
  /**
   * Timing diagram on a time axis in ns, as a fragment. sp: {x0 (x of t0), y (top), t0 (0), t1, P (px per ns), rowH (40),
   * amp (10), size (12.5), nameX, rows: [{name, kind: 'bit' | 'bus', ch: [[t, v]…] (see hist), col, nameCol, body (name in
   * the body font), gap (space above), size (value text of a bus), colOf({a, b, v}) (color of one value of a bus)}],
   * edges: [{t, col, w, r0, r1 (first and last row), below (px past the last row)}] (dashed verticals),
   * shade: [[t_a, t_b, color, row_a, row_b]]}. Unknown values are drawn in red and Z at mid-height in the warning color,
   * as the simulator's waveform viewer draws them. Returns {svg, X(t), mid(r), hi(r), lo(r), top(r), bot}.
   */
  function waves(sp) {
    const size = sp.size || 12.5, rowH = sp.rowH || 40, amp = sp.amp || 10, P = sp.P, x0 = sp.x0, t0 = sp.t0 || 0, t1 = sp.t1;
    const X = (t) => n1(x0 + (t - t0) * P);
    const tops = [];
    let yy = sp.y || 0;
    sp.rows.forEach((r) => { yy += r.gap || 0; tops.push(yy); yy += rowH; });
    const bot = yy;
    const mid = (r) => tops[r] + rowH / 2, hi = (r) => mid(r) - amp, lo = (r) => mid(r) + amp;
    const path = (d, col, w) => (d ? '<path d="' + d + '" style="fill:none;stroke:' + col + ';stroke-width:' + (w || 2.2) + ';stroke-linecap:round;stroke-linejoin:round"/>' : '');
    let s = '';
    (sp.shade || []).forEach(([a, b, col, ra, rb]) => {
      const ya = ra == null ? tops[0] : tops[ra], yb = rb == null ? bot : tops[rb] + rowH;
      s += '<rect x="' + X(a) + '" y="' + n1(ya + 2) + '" width="' + n1((b - a) * P) + '" height="' + n1(yb - ya - 4) + '" rx="3" style="fill:' + col + ';fill-opacity:0.13"/>';
    });
    (sp.edges || []).forEach((e) => {
      const ya = tops[e.r0 || 0], yb = e.r1 == null ? bot : tops[e.r1] + rowH;
      s += '<line x1="' + X(e.t) + '" y1="' + n1(ya + 2) + '" x2="' + X(e.t) + '" y2="' + n1(yb - 2 + (e.below || 0)) + '" style="stroke:' + (e.col || C.mut) + ';stroke-width:' + (e.w || 1.2) + ';stroke-dasharray:3 4;opacity:' + (e.col ? 0.9 : 0.7) + '"/>';
    });
    sp.rows.forEach((row, r) => {
      const col = row.col || C.ink;
      if (row.name) s += S.lbl(sp.nameX == null ? x0 - 12 : sp.nameX, mid(r) + size * 0.36, row.name, { size, w: 600, anchor: 'end', mono: !row.body, col: row.nameCol || col });
      const segs = [];
      row.ch.forEach(([t, v], i) => {
        const e = i + 1 < row.ch.length ? row.ch[i + 1][0] : Infinity;
        const a = Math.max(t, t0), b = Math.min(e, t1);
        if (b > a) segs.push({ a, b, v });
      });
      if (row.kind === 'bus') {
        segs.forEach((g) => {
          const xa = X(g.a), xb = X(g.b), c = Math.min(4, (xb - xa) / 2);
          const flatL = g.a <= t0, flatR = g.b >= t1;
          const pts = [[flatL ? xa : xa + c, hi(r)], [flatR ? xb : xb - c, hi(r)]];
          if (!flatR) pts.push([xb, mid(r)]);
          pts.push([flatR ? xb : xb - c, lo(r)], [flatL ? xa : xa + c, lo(r)]);
          if (!flatL) pts.push([xa, mid(r)]);
          const cc = g.v == null ? C.bad : (row.colOf && row.colOf(g)) || col;
          s += '<polygon points="' + pts.map((p) => n1(p[0]) + ',' + n1(p[1])).join(' ') + '" style="fill:' + cc + ';fill-opacity:' + (g.v == null ? 0.22 : 0.1) + ';stroke:' + cc + ';stroke-width:1.8;stroke-linejoin:round"/>';
          const fs = row.size || 12;
          if (g.v != null && g.v !== '' && xb - xa - 6 >= String(g.v).length * fs * 0.62) s += S.lbl((xa + xb) / 2, mid(r) + fs * 0.36, g.v, { size: fs, w: 600, anchor: 'middle', mono: true, col: cc });
        });
        return;
      }
      const span = (v) => (v === 'x' ? [hi(r), lo(r)] : v === 'z' ? [mid(r), mid(r)] : v ? [hi(r), hi(r)] : [lo(r), lo(r)]);
      let dc = '', dx = '', dz = '';
      segs.forEach((g, i) => {
        const xa = X(g.a), xb = X(g.b), ys = span(g.v);
        if (g.v === 'x') {
          s += '<rect x="' + xa + '" y="' + n1(hi(r)) + '" width="' + n1(xb - xa) + '" height="' + n1(2 * amp) + '" style="fill:' + C.bad + ';fill-opacity:0.22"/>';
          dx += 'M' + xa + ' ' + n1(hi(r)) + 'H' + xb + 'M' + xa + ' ' + n1(lo(r)) + 'H' + xb;
        } else if (g.v === 'z') dz += 'M' + xa + ' ' + n1(mid(r)) + 'H' + xb;
        else dc += 'M' + xa + ' ' + n1(ys[0]) + 'H' + xb;
        if (i && segs[i - 1].v !== g.v) {
          const ps = span(segs[i - 1].v);
          const edge = 'M' + xa + ' ' + n1(Math.min(ps[0], ys[0])) + 'V' + n1(Math.max(ps[1], ys[1]));
          if (g.v === 'x' || segs[i - 1].v === 'x') dx += edge; else dc += edge;
        }
      });
      s += path(dc, col) + path(dz, C.warn) + path(dx, C.bad, 2);
    });
    return { svg: s, bot, X, mid, hi, lo, top: (r) => tops[r] };
  }
  /** Time axis under a diagram: a line with a tick and a number every `step` ns (o.every: a number on every n-th tick),
   *  and "ns" after the last number (not with o.unit === false). */
  function axis(X, y, t0, t1, step, o = {}) {
    let s = S.wire([[X(t0), y], [X(t1), y]], { col: C.ink, w: 1.6 });
    let k = 0;
    for (let t = t0; t <= t1 + 1e-9; t += step, k++) {
      s += S.wire([[X(t), y], [X(t), y + 6]], { col: C.ink, w: 1.6 });
      if (k % (o.every || 1) === 0) s += S.lbl(X(t), y + 22, String(t), { size: 12, anchor: 'middle', mono: true, col: C.mut });
    }
    return o.unit === false ? s : s + S.lbl(X(t1) + 22, y + 22, 'ns', { size: 12, col: C.mut, anchor: 'middle' });
  }
  /** Dimension line: arrowheads and end ticks between x1 and x2. */
  const dim = (x1, x2, y, col) => {
    const c = col || C.mut, m = (x1 + x2) / 2;
    return S.arrow([[m, y], [x2, y]], { col: c, w: 1.5, head: 7 }) + S.arrow([[m, y], [x1, y]], { col: c, w: 1.5, head: 7 }) +
      S.wire([[x1, y - 5], [x1, y + 5]], { col: c, w: 1.5 }) + S.wire([[x2, y - 5], [x2, y + 5]], { col: c, w: 1.5 });
  };
  /** Signal arrow in the wire color. */
  const flow = (pts, o = {}) => S.arrow(pts.map((p) => [n1(p[0]), n1(p[1])]), { col: o.col || C.wire, w: o.w || 2, head: o.head || 9, dash: o.dash });
  /** A drawn check mark and a drawn cross (the fonts of the site need not have the glyphs). */
  const tick = (x, y, col) => S.wire([[x, y], [x + 3.5, y + 4], [x + 10, y - 5]], { col: col || C.good, w: 2.2 });
  const cross = (x, y, col) => S.wire([[x, y - 4.5], [x + 9, y + 4.5]], { col: col || C.bad, w: 2.2 }) + S.wire([[x, y + 4.5], [x + 9, y - 4.5]], { col: col || C.bad, w: 2.2 });
  /** A numbered step marker. */
  const badge = (x, y, n) => '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="10" style="fill:' + C.acc + '"/>' + S.lbl(x, y + 4.4, String(n), { anchor: 'middle', size: 12.5, w: 700, col: 'var(--c-bg)' });
  const memo = {};
  /** Build once; a failure of the simulator leaves a short note in place of the drawing instead of breaking the page. */
  const once = (key, build) => {
    if (memo[key]) return memo[key];
    let svg;
    try { svg = build(); } catch (e) {
      if (typeof console !== 'undefined') console.error(e);
      svg = S.open(480, 60, 'This figure could not be drawn.') + S.lbl(240, 35, 'This figure could not be drawn.', { anchor: 'middle', col: C.mut }) + S.close();
    }
    return (memo[key] = svg);
  };

  /* ------------------------------------------------------------------ 1. board against simulator */
  F.flow = () => once('flow', () => {
    const r = example('counter4');
    const t1 = 70;
    let s = S.open(720, 300, 'Two ways to try the counter. On the board the design is synthesized, placed and routed for minutes and loaded into an FPGA, where the clock, the reset and the count are hidden and only an LED shows. In the simulator the same design and a testbench run in seconds and the waveform shows clk, rst and count at every moment.');
    // the board
    s += S.lbl(20, 24, 'On the board: minutes for each try, and one LED to look at', { w: 700, size: 13.5 });
    s += S.blk(20, 40, 150, 52, 'the design', { col: C.acc, sub: 'HDL of the counter' });
    s += flow([[170, 66], [206, 66]]);
    s += S.blk(206, 40, 190, 52, 'synthesize, place, route', { sub: 'a few minutes' });
    s += flow([[396, 66], [432, 66]]);
    s += S.blk(432, 40, 160, 52, 'FPGA', { sub: 'clk, rst, count: hidden' });
    s += flow([[592, 66], [636, 66]]);
    s += '<circle cx="656" cy="66" r="13" style="fill:var(--c-panel);stroke:' + C.ink + ';stroke-width:2"/>';
    s += S.lbl(656, 104, 'the LED stays dark', { anchor: 'middle', size: 12.5, w: 600, col: C.bad });
    s += '<line x1="20" y1="124" x2="700" y2="124" style="stroke:var(--c-line);stroke-width:1.2"/>';
    // the simulator
    s += S.lbl(20, 150, 'In the simulator: seconds for each try, and every signal on record', { w: 700, size: 13.5 });
    s += S.blk(20, 166, 150, 46, 'the design', { col: C.acc, sub: 'the same HDL' });
    s += S.blk(20, 226, 150, 46, 'the testbench', { sub: 'drives and checks', dash: '6 4' });
    s += S.blk(212, 192, 140, 54, 'simulator', { sub: 'runs both' });
    s += flow([[170, 189], [190, 189], [190, 208], [212, 208]]);
    s += flow([[170, 249], [190, 249], [190, 230], [212, 230]]);
    s += flow([[352, 219], [388, 219]]);
    s += '<rect x="388" y="162" width="316" height="126" rx="8" style="fill:var(--c-bg);stroke:var(--c-line);stroke-width:1.2"/>';
    const wv = waves({
      x0: 452, y: 168, t1, P: 3.4, rowH: 30, amp: 8, nameX: 442, size: 12,
      rows: [
        { name: 'clk', kind: 'bit', ch: hist(r, 'clk'), col: C.clk },
        { name: 'rst', kind: 'bit', ch: hist(r, 'rst') },
        { name: 'count', kind: 'bus', ch: hist(r, 'count'), col: C.acc },
      ],
    });
    s += wv.svg;
    for (let t = 0; t <= t1; t += 10) {
      s += S.wire([[wv.X(t), 262], [wv.X(t), 266]], { col: C.mut, w: 1.2 });
      if (t % 20 === 0) s += S.lbl(wv.X(t), 281, String(t), { size: 11.5, anchor: 'middle', mono: true, col: C.mut });
    }
    s += S.wire([[wv.X(0), 262], [wv.X(t1), 262]], { col: C.mut, w: 1.2 });
    s += S.lbl(wv.X(t1) - 2, 281, 'ns', { size: 11.5, anchor: 'end', col: C.mut });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 2. the parts of a testbench */
  F.structure = (narrow) => once('structure' + (narrow ? 'N' : ''), () => {
    const label = 'A testbench: a clock generator and a stimulus block drive the design under test; a checker gets the clock, the inputs and the outputs, compares the outputs with expected values and reports pass or fail. The testbench itself has no ports and is never synthesized.';
    let s;
    if (!narrow) {
      s = S.open(720, 314, label);
      s += S.rect(12, 34, 696, 252, { r: 12, w: 1.8, col: C.mut, dash: '6 5', fill: 'none' });
      s += S.lbl(26, 24, 'The testbench: no ports, never synthesized', { w: 700, size: 13.5 });
      s += S.blk(34, 62, 168, 56, 'clock generator', { col: C.clk, sub: 'toggles clk forever' });
      s += S.blk(34, 190, 168, 56, 'stimulus', { sub: 'reset, then the inputs' });
      s += S.tint(290, 92, 160, 124, C.acc, { r: 8 });
      s += S.lbl(370, 151, 'DUT', { w: 700, size: 15, anchor: 'middle', col: C.acc });
      s += S.lbl(370, 171, 'design under test', { size: 12.5, anchor: 'middle', col: C.mut });
      s += S.blk(538, 62, 152, 86, 'checker', { col: C.good, sub: 'outputs = expected?' });
      s += S.blk(538, 196, 152, 50, 'report', { col: C.good, sub: 'errors = 0?' });
      // clk to the DUT and to the checker
      s += flow([[202, 90], [246, 90], [246, 118], [290, 118]], { col: C.clk });
      s += S.wire([[246, 90], [246, 50], [512, 50], [512, 80]], { col: C.clk });
      s += flow([[512, 80], [538, 80]], { col: C.clk });
      s += S.dot(246, 90, { col: C.clk, r: 3.6 });
      s += S.sig(224, 82, 'clk', { anchor: 'middle', col: C.clk });
      // the inputs to the DUT and to the checker
      s += flow([[202, 218], [252, 218], [252, 190], [290, 190]]);
      s += S.wire([[252, 218], [252, 266], [512, 266], [512, 130]]);
      s += flow([[512, 130], [538, 130]]);
      s += S.dot(252, 218, { col: C.wire, r: 3.6 });
      s += S.lbl(226, 210, 'inputs', { anchor: 'middle', size: 12.5, w: 600 });
      // the outputs
      s += flow([[450, 154], [488, 154], [488, 105], [538, 105]]);
      s += S.lbl(456, 174, 'outputs', { size: 12.5, w: 600 });
      s += flow([[614, 148], [614, 196]]);
      s += S.lbl(624, 177, 'pass / FAIL', { size: 12, col: C.mut });
      s += S.note(360, 306, 'In VHDL the testbench is an entity with no port list, in Verilog a module with no port list.', { anchor: 'middle' });
      return s + S.close();
    }
    s = S.open(360, 480, label);
    s += S.rect(6, 32, 348, 420, { r: 12, w: 1.8, col: C.mut, dash: '6 5', fill: 'none' });
    s += S.lbl(14, 22, 'The testbench: no ports', { w: 700, size: 13.5 });
    s += S.blk(18, 48, 154, 54, 'clock generator', { col: C.clk, sub: 'toggles clk', size: 12.5 });
    s += S.blk(188, 48, 154, 54, 'stimulus', { sub: 'reset, inputs' });
    s += S.tint(90, 164, 180, 80, C.acc, { r: 8 });
    s += S.lbl(180, 201, 'DUT', { w: 700, size: 15, anchor: 'middle', col: C.acc });
    s += S.lbl(180, 221, 'design under test', { size: 12.5, anchor: 'middle', col: C.mut });
    s += S.blk(90, 304, 180, 60, 'checker', { col: C.good, sub: 'outputs = expected?' });
    s += S.blk(90, 398, 180, 44, 'report', { col: C.good, sub: 'errors = 0?' });
    s += flow([[96, 102], [96, 134], [140, 134], [140, 164]], { col: C.clk });
    s += S.sig(104, 124, 'clk', { col: C.clk });
    s += flow([[264, 102], [264, 134], [220, 134], [220, 164]]);
    s += S.lbl(256, 124, 'inputs', { anchor: 'end', size: 12.5, w: 600 });
    s += S.wire([[40, 102], [40, 322]], { col: C.clk }) + flow([[40, 322], [90, 322]], { col: C.clk });
    s += S.wire([[320, 102], [320, 346]]) + flow([[320, 346], [270, 346]]);
    s += flow([[180, 244], [180, 304]]);
    s += S.lbl(190, 279, 'outputs', { size: 12.5, w: 600 });
    s += flow([[180, 364], [180, 398]]);
    s += S.lbl(190, 386, 'pass / FAIL', { size: 12, col: C.mut });
    s += S.note(180, 471, 'VHDL: an entity, Verilog: a module, without ports', { anchor: 'middle', size: 12 });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 3. events and delta cycles */
  F.events = () => once('events', () => {
    const r = example('dff');
    const tEnd = 35, tz = 25;
    const names = ['clk', 'rst', 'd', 'q'];
    const colOf = (n) => (n === 'clk' ? C.clk : n === 'q' ? C.acc : C.ink);
    // what changes at each event time
    const changed = (n, t) => {
      const sg = r.sig(n);
      if (t > 0) return sg.ht.indexOf(t * 1000) >= 0;
      return H.fmtVal(sg.type, sg.isNum ? sg.ia : { a: sg.ia, b: sg.ib, u: sg.iu }, 'unsigned', r.lang) !== at(r, n, 0);
    };
    const evs = r.steps.filter((st) => st.t <= tEnd).map((st) => ({ t: st.t, ch: names.filter((n) => changed(n, st.t)).map((n) => [n, at(r, n, st.t)]) }));
    const zoom = r.steps.find((st) => st.t === tz);
    const next = r.steps.find((st) => st.t > tz);
    const qUp = zoom.ups.find((u) => u.name === 'q');
    const before = (n) => at(r, n, tz - 0.001);
    let s = S.open(720, 350, 'The event list of the D flip-flop testbench in its first 35 ns: an event every 5 ns, each with the signals that change, and the simulator jumping from one to the next. Enlarged, the instant 25 ns: clk becomes 1, the flip-flop process wakes and assigns q, and q becomes ' + at(r, 'q', tz) + ' one delta cycle later, still at 25 ns.');
    s += S.lbl(20, 24, 'The first events of the D flip-flop testbench', { w: 700, size: 13.5 });
    s += S.note(20, 44, 'The simulator jumps from one event to the next. Between events nothing changes, so nothing is computed.');
    const X = (t) => n1(64 + t * 17);
    const ya = 132;
    // the instant that is enlarged below
    s += S.tint(X(tz) - 38, 58, 76, 102, C.acc, { op: 0.09, w: 1.4, r: 8 });
    s += S.wire([[X(tz) - 38, 160], [20, 196]], { col: C.acc, w: 1.2, dash: '4 4' }) + S.wire([[X(tz) + 38, 160], [700, 196]], { col: C.acc, w: 1.2, dash: '4 4' });
    s += S.arrow([[40, ya], [696, ya]], { col: C.ink, w: 1.6, head: 8 });
    evs.forEach((ev, i) => {
      const x = X(ev.t);
      s += S.dot(x, ya, { r: 4.5, col: C.ink });
      s += S.lbl(x, ya + 21, String(ev.t), { size: 12, anchor: 'middle', mono: true, col: C.mut });
      ev.ch.forEach(([n, v], k) => { s += S.sig(x, 96 - k * 18, n + ' = ' + v, { anchor: 'middle', col: colOf(n) }); });
      if (i + 1 < evs.length) {
        const xb = X(evs[i + 1].t), m = (x + xb) / 2;
        s += '<path d="M' + (x + 6) + ' ' + (ya - 6) + ' Q' + n1(m) + ' ' + (ya - 30) + ' ' + (xb - 6) + ' ' + (ya - 6) + '" style="fill:none;stroke:' + C.mut + ';stroke-width:1.5"/>';
        s += S.head(xb - 6, ya - 6, Math.atan2(24, xb - 6 - m), { col: C.mut, head: 7 });
      }
    });
    s += S.lbl(700, ya + 21, 'ns', { size: 12, col: C.mut, anchor: 'end' });
    // the instant enlarged
    s += S.tint(20, 196, 680, 142, C.acc, { op: 0.06, w: 1.4, r: 10 });
    s += S.lbl(36, 220, 'Inside the instant ' + tz + ' ns: two delta cycles, and no simulated time passes', { w: 700, size: 13 });
    const stage = (x, w, head, main, col) =>
      (col ? S.tint(x, 234, w, 62, col, { r: 6 }) : S.rect(x, 234, w, 62, { r: 6, w: 2 })) +
      S.lbl(x + w / 2, 257, head, { size: 12.5, anchor: 'middle', col: C.mut }) +
      S.lbl(x + w / 2, 280, main, { size: 13, w: 700, anchor: 'middle', col: col || C.ink });
    s += stage(36, 150, tz + ' ns', 'clk becomes ' + at(r, 'clk', tz), C.clk);
    s += flow([[186, 265], [214, 265]]);
    s += stage(214, 284, 'the flip-flop’s process wakes', 'reads rst = ' + before('rst') + ', d = ' + before('d') + ': assigns q <= ' + (before('rst') === '1' ? '0' : 'd'), null);
    s += flow([[498, 265], [526, 265]]);
    s += stage(526, 158, tz + ' ns + ' + (qUp ? qUp.n : 1) + ' delta', 'q becomes ' + at(r, 'q', tz), C.acc);
    s += S.note(36, 322, 'Nothing is left to do at ' + tz + ' ns, so the simulator jumps to the next event, at ' + next.t + ' ns.');
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 4. clock and reset */
  F.clock = () => once('clock', () => {
    const files = [{ name: 'tb', text: SRC.clk }];
    const r = run('clk', files, 'vhdl', 50);
    const r0 = run('clk0', [{ name: 'tb', text: SRC.clk.replace("std_logic := '0';  -- start known!", 'std_logic;')}], 'vhdl', 50);
    const t1 = 50;
    const up = rises(r, 'clk');
    const T = up[1] - up[0], half = up[0];
    const rel = rises(r, 'rst_n')[0];
    const never = hist(r0, 'clk').every((c) => c[1] === 'x');
    let s = S.open(720, 276, 'Waveforms of the clock-and-reset listing from 0 to 50 ns. clk starts at 0 and toggles every ' + half + ' ns: rising edges at ' + up.join(', ') + ' ns, a period of ' + T + ' ns. rst_n is low until ' + rel + ' ns, then high. Below, the same clock declared without an initial value: it stays unknown for the whole run.');
    const wv = waves({
      x0: 112, y: 50, t1, P: 11.4, rowH: 44, amp: 11,
      shade: [[0, rel, C.warn, 0, 1]],
      rows: [
        { name: 'clk', kind: 'bit', ch: hist(r, 'clk'), col: C.clk },
        { name: 'rst_n', kind: 'bit', ch: hist(r, 'rst_n') },
        { name: 'clk', kind: 'bit', ch: hist(r0, 'clk'), nameCol: C.bad, gap: 44 },
      ],
    });
    s += wv.svg;
    s += dim(wv.X(0), wv.X(half), 32) + S.lbl((wv.X(0) + wv.X(half)) / 2, 22, half + ' ns', { anchor: 'middle', size: 12.5, w: 600, col: C.mut });
    s += dim(wv.X(up[0]), wv.X(up[1]), 32);
    s += S.lbl(wv.X(up[1]) + 12, 36.5, 'one period: T = 2 × ' + half + ' ns = ' + T + ' ns, so f = ' + n1(1000 / T) + ' MHz', { size: 12.5, w: 600, col: C.mut });
    s += S.lbl(wv.X(rel / 2), wv.mid(1) + 1, 'reset active: ' + rel + ' ns', { anchor: 'middle', size: 12.5, w: 600, col: C.warn });
    s += S.lbl(wv.X((rel + t1) / 2), wv.lo(1) - 1, 'released', { anchor: 'middle', size: 12.5, w: 600, col: C.mut });
    s += S.lbl(112, wv.top(2) - 10, 'Declared without the initial value', { w: 700, size: 13 });
    if (never) s += S.lbl(wv.X(t1 / 2), wv.mid(2) + 4.5, 'unknown from the first moment to the last: inverting unknown gives unknown', { anchor: 'middle', size: 12.5, w: 600, col: C.bad });
    s += axis(wv.X, wv.bot + 8, 0, t1, 5);
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 5. where to drive and where to check */
  F.timing = (narrow) => once('timing' + (narrow ? 'N' : ''), () => {
    const r = example('dff');
    const t1 = narrow ? 35 : 55;
    const up = rises(r, 'clk').filter((t) => t < t1);
    // the moments at which the stimulus process of the testbench acts, and its three asserts in this window
    const acts = r.steps.filter((st) => st.t > 0 && st.t < t1 && st.runs.some((n) => /stimulus/.test(n))).map((st) => st.t);
    const checks = [20, 30, 40].filter((t) => acts.indexOf(t) >= 0);
    const failed = r.msgs.some((m) => m.fail);
    const W = narrow ? 360 : 720, x0 = narrow ? 52 : 96, P = narrow ? 8.6 : 10.6;
    let s = S.open(W, narrow ? 300 : 330, 'Timing of the D flip-flop testbench. The flip-flop samples rst and d at the rising clock edges, at ' + up.join(', ') + ' ns. The testbench checks q and then changes rst or d at the falling edges, at ' + acts.join(', ') + ' ns, half a period away from every rising edge.');
    const leg = (y, col, text) => '<line x1="' + (narrow ? 8 : 20) + '" y1="' + (y - 4) + '" x2="' + (narrow ? 34 : 50) + '" y2="' + (y - 4) + '" style="stroke:' + col + ';stroke-width:2;stroke-dasharray:4 4"/>' + S.lbl(narrow ? 40 : 58, y, text, { size: narrow ? 12 : 12.5, w: 600, col });
    s += leg(20, C.acc, narrow ? 'rising edge: the flip-flop samples' : 'rising edge: the flip-flop samples rst and d');
    s += leg(40, C.good, narrow ? 'falling edge: check q, change inputs' : 'falling edge: the testbench checks q, then changes rst or d');
    const wv = waves({
      x0, y: 54, t1, P, rowH: 40, amp: 10, size: narrow ? 12 : 12.5,
      edges: up.map((t) => ({ t, col: C.acc, r0: 0, r1: 3 })).concat(acts.map((t) => ({ t, col: C.good, r0: 0, r1: 3, below: 8 }))),
      rows: [
        { name: 'clk', kind: 'bit', ch: hist(r, 'clk'), col: C.clk },
        { name: 'rst', kind: 'bit', ch: hist(r, 'rst') },
        { name: 'd', kind: 'bit', ch: hist(r, 'd') },
        { name: 'q', kind: 'bit', ch: hist(r, 'q') },
      ],
    });
    s += wv.svg;
    // what the flip-flop sees at each rising edge
    up.forEach((t) => [1, 2].forEach((row) => {
      const v = level(at(r, row === 1 ? 'rst' : 'd', t - 0.001));
      s += S.dot(wv.X(t), n1(v === 1 ? wv.hi(row) : wv.lo(row)), { r: 3.8, col: C.acc });
    }));
    // the checks
    const yc = wv.bot + 24;
    s += S.lbl(x0 - 12, yc + 4.5, narrow ? 'check' : 'checks', { size: narrow ? 12 : 12.5, w: 600, anchor: 'end', col: C.good });
    checks.forEach((t) => {
      const x = wv.X(t), q = level(at(r, 'q', t));
      s += S.dot(x, n1(q === 1 ? wv.hi(3) : wv.lo(3)), { r: 3.8, col: C.good });
      s += S.sig(x - 8, yc + 4.5, 'q = ' + at(r, 'q', t), { anchor: 'middle', col: C.good });
      s += failed ? '' : tick(x + 17, yc + 1);
    });
    let ya = yc + 22;
    if (!narrow) {
      const tc = 30;
      s += dim(wv.X(tc - 5), wv.X(tc), ya + 4, C.mut) + dim(wv.X(tc), wv.X(tc + 5), ya + 4, C.mut);
      s += S.lbl(wv.X(tc - 2.5), ya + 24, '5 ns', { anchor: 'middle', size: 12, w: 600, col: C.mut }) + S.lbl(wv.X(tc + 2.5), ya + 24, '5 ns', { anchor: 'middle', size: 12, w: 600, col: C.mut });
      s += S.note(wv.X(tc - 5) - 12, ya + 8.5, 'd changes half a period away from both edges', { anchor: 'end' });
      ya += 36;
    }
    s += axis(wv.X, ya + 2, 0, t1, 5, { every: narrow ? 2 : 1, unit: !narrow });
    if (narrow) s += S.lbl(W - 2, ya + 24, 'ns', { size: 12, col: C.mut, anchor: 'end' });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 6. reading a waveform */
  F.reading = () => once('reading', () => {
    const r = example('counter4');
    const ta = 80, tb = 140, tc = 118;
    let s = S.open(720, 330, 'How a waveform viewer draws values: a single bit as a low or a high line, a vector as a chain of boxes with the value inside, an unknown value in red, high impedance as a line at mid-height. Below, a piece of the counter waveform from ' + ta + ' to ' + tb + ' ns with the cursor at ' + tc + ' ns, where clk is ' + at(r, 'clk', tc) + ' and count is ' + at(r, 'count', tc) + ': ' + at(r, 'count', tc, 'bin') + ' in binary, ' + at(r, 'count', tc, 'hex') + ' in hexadecimal, ' + at(r, 'count', tc, 'signed') + ' as a signed number.');
    // the four ways of drawing a value
    const kinds = [
      ['A single bit', 'a low line and a high line', { kind: 'bit', ch: [[0, 0], [3, 1], [9, 0]] }],
      ['A vector', 'a box for each value', { kind: 'bus', ch: [[0, '3'], [5, '4'], [10, '5']], col: C.acc }],
      ['Unknown: U, X, x', 'drawn in red', { kind: 'bit', ch: [[0, 'x'], [8, 0]] }],
      ['High impedance: Z', 'a line at mid-height', { kind: 'bit', ch: [[0, 'z'], [8, 1]] }],
    ];
    kinds.forEach(([title, note, row], i) => {
      const x = 24 + i * 174;
      s += S.lbl(x, 24, title, { w: 700, size: 13 });
      s += waves({ x0: x, y: 34, t1: 15, P: 9.6, rowH: 40, amp: 11, rows: [row] }).svg;
      s += S.note(x, 94, note);
    });
    s += '<line x1="20" y1="110" x2="700" y2="110" style="stroke:var(--c-line);stroke-width:1.2"/>';
    // a piece of the counter's waveform with the cursor
    s += S.lbl(24, 136, 'A piece of the counter’s waveform with the cursor on it', { w: 700, size: 13.5 });
    const up = rises(r, 'clk').filter((t) => t > ta && t < tb);
    const wv = waves({
      x0: 160, y: 162, t0: ta, t1: tb, P: 8.8, rowH: 40, amp: 10, nameX: 86,
      edges: up.map((t) => ({ t })),
      rows: [
        { name: 'clk', kind: 'bit', ch: hist(r, 'clk'), col: C.clk },
        { name: 'count', kind: 'bus', ch: hist(r, 'count'), col: C.acc },
      ],
    });
    s += wv.svg;
    s += S.lbl(146, 156, 'at the cursor', { anchor: 'end', size: 12, col: C.an });
    s += S.sig(146, wv.mid(0) + 4.5, at(r, 'clk', tc), { anchor: 'end', size: 13, w: 700, col: C.an });
    s += S.sig(146, wv.mid(1) + 4.5, at(r, 'count', tc), { anchor: 'end', size: 13, w: 700, col: C.an });
    s += S.wire([[wv.X(tc), 150], [wv.X(tc), wv.bot + 8]], { col: C.an, w: 2 });
    s += S.lbl(wv.X(tc) + 8, 156, 'cursor at ' + tc + ' ns', { size: 12.5, w: 600, col: C.an });
    s += axis(wv.X, wv.bot + 8, ta, tb, 10);
    // the same value in each radix
    s += S.lbl(24, 310, 'count at the cursor in each radix:', { size: 13, w: 600 });
    [['binary', 'bin'], ['hexadecimal', 'hex'], ['unsigned', 'unsigned'], ['signed', 'signed']].forEach(([name, radix], i) => {
      const w = [98, 120, 100, 92][i], x = 250 + [0, 108, 238, 348][i];
      s += S.tint(x, 292, w, 28, C.acc, { r: 14, w: 1.4, op: 0.1 });
      s += S.lbl(x + 12, 310.5, name, { size: 12, col: C.mut });
      s += S.sig(x + w - 12, 310.5, at(r, 'count', tc, radix).replace('-', '−'), { anchor: 'end', size: 13, w: 700 });
    });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 7. expected against actual */
  F.check = () => once('check', () => {
    const tbV = { name: 'tb', text: SRC.checkVhdl };
    const good = run('check-ok', [{ name: 'design', text: SRC.addVhdl(false) }, tbV], 'vhdl', 100);
    const bad = run('check-bug', [{ name: 'design', text: SRC.addVhdl(true) }, tbV], 'vhdl', 100);
    const badV = run('check-bug-v', [{ name: 'design', text: SRC.addVlog(true) }, { name: 'tb', text: SRC.checkVlog }], 'verilog', 100);
    const expected = '0110';
    const line = (m) => m.t + ' ns  ' + m.text;
    let s = S.open(760, 296, 'One check with two adders. Inputs a = 0010 and b = 0100, expected sum 0110. The correct adder returns ' + at(good, 'sum', 10, 'bin') + ': equal, nothing is reported and the summary says ' + good.msgs[good.msgs.length - 1].text + '. The faulty adder returns ' + at(bad, 'sum', 10, 'bin') + ': different, the console shows ' + bad.msgs[0].text + ' in VHDL and ' + badV.msgs[0].text + ' in Verilog, and the summary says ' + bad.msgs[bad.msgs.length - 1].text + '.');
    const panel = (x0, r, title, ok) => {
      const sum = at(r, 'sum', 10, 'bin');
      let p = S.title(x0 + 170, 24, title);
      p += S.sig(x0 + 100, 57.5, 'a = ' + at(r, 'a', 10, 'bin'), { anchor: 'end' }) + S.sig(x0 + 100, 81.5, 'b = ' + at(r, 'b', 10, 'bin'), { anchor: 'end' });
      p += flow([[x0 + 106, 53], [x0 + 130, 53]]) + flow([[x0 + 106, 77], [x0 + 130, 77]]);
      p += S.blk(x0 + 130, 40, 110, 50, 'adder', { col: C.acc, sub: 'the DUT' });
      p += flow([[x0 + 185, 90], [x0 + 185, 110]]);
      const off = (i) => sum[i] !== expected[i]; // a bit that differs
      const cell = { w: 26, h: 26, size: 14, fill: (i) => (off(i) ? C.bad : C.panel), color: (i) => (off(i) ? 'var(--c-bg)' : C.ink), stroke: (i) => (off(i) ? C.bad : C.line) };
      p += S.sig(x0 + 122, 127.5, 'sum', { anchor: 'end' }) + S.bits(x0 + 133, 110, sum.split(''), cell).svg;
      p += S.sig(x0 + 122, 161.5, 'expected', { anchor: 'end' }) + S.bits(x0 + 133, 144, expected.split(''), { w: 26, h: 26, size: 14, stroke: (i) => (off(i) ? C.bad : C.line) }).svg;
      p += (ok ? tick(x0 + 250, 141, C.good) : cross(x0 + 250, 140, C.bad));
      p += S.lbl(x0 + 268, 136.5, ok ? 'equal:' : 'different:', { size: 13, w: 700, col: ok ? C.good : C.bad });
      p += S.lbl(x0 + 268, 154, ok ? 'no message' : 'a FAIL line', { size: 12.5, col: C.mut });
      return p;
    };
    s += panel(0, good, 'The adder is right', true);
    s += S.divider(350, 14, 282);
    s += panel(385, bad, 'The adder has a bug', false);
    // the console of each run
    const cl = S.listing(20, 190, good.msgs.map(line), { title: 'Console', w: 310, hi: { [good.msgs.length - 1]: C.good } });
    s += cl.svg;
    const lines = [line(bad.msgs[0]), line(badV.msgs[0]), line(bad.msgs[bad.msgs.length - 1])];
    const cr = S.listing(370, 190, lines, { title: 'Console', w: 372, hi: { 0: C.bad, 1: C.bad }, col: { 0: C.bad, 1: C.bad } });
    s += cr.svg;
    s += S.lbl(cr.x1 - 12, cr.lineY(0), 'VHDL', { anchor: 'end', size: 12, col: C.mut }) + S.lbl(cr.x1 - 12, cr.lineY(1), 'Verilog', { anchor: 'end', size: 12, col: C.mut });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 8. the adder of the worked example */
  F.adder = () => once('adder', () => {
    let s = S.open(520, 178, 'A 4-bit adder as a block: inputs a and b, 4 bits each, and a 1-bit carry in cin; outputs sum, 4 bits, and cout. The testbench holds each input combination for 10 ns.');
    s += S.blk(200, 22, 130, 116, '4-bit adder', { col: C.acc, sub: 'the DUT' });
    [['a', 46, 4], ['b', 80, 4], ['cin', 114, 1]].forEach(([n, y, w]) => {
      s += flow([[92, y], [200, y]]) + S.sig(82, y + 4.5, n, { anchor: 'end', size: 13, w: 700 });
      if (w > 1) s += S.busmark(146, y, w);
      else s += S.lbl(146, y - 9, '1', { size: 12, anchor: 'middle', col: C.mut });
    });
    [['sum', 60, 4], ['cout', 100, 1]].forEach(([n, y, w]) => {
      s += flow([[330, y], [438, y]]) + S.sig(448, y + 4.5, n, { size: 13, w: 700 });
      if (w > 1) s += S.busmark(384, y, w);
      else s += S.lbl(384, y - 9, '1', { size: 12, anchor: 'middle', col: C.mut });
    });
    s += S.note(260, 166, 'The testbench holds each input combination for 10 ns.', { anchor: 'middle' });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 9. how fast 2^n grows */
  F.growth = () => once('growth', () => {
    const nMax = 70, dMax = 22; // input bits, decades
    const x0 = 86, x1 = 540, y0 = 262, y1 = 36;
    const X = (n) => n1(x0 + ((x1 - x0) * n) / nMax);
    const Y = (d) => n1(y0 - ((y0 - y1) * d) / dMax);
    const lg = (v) => Math.log10(v);
    const sup = (k) => '<tspan dy="-6" style="font-size:11.5px">' + k + '</tspan><tspan dy="6">​</tspan>';
    const pow = (k) => '10' + sup(k);
    const raw = (x, y, html, o = {}) => '<text x="' + n1(x) + '" y="' + n1(y) + '"' + (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + ' style="font:' + (o.w || 500) + ' ' + (o.size || 12.5) + 'px var(--font-body);fill:' + (o.col || C.ink) + '">' + html + '</text>';
    const rate = 1e6, year = 365.25 * 24 * 3600; // vectors per second of computer time, seconds in a year
    const v9 = 2 ** 9, v65 = 2 ** 65;
    const sig2 = (v) => { const e = Math.floor(lg(v)); return (v / 10 ** e).toFixed(1) + ' × ' + pow(e); };
    let s = S.open(720, 310, 'Number of vectors of an exhaustive test, 2 to the power n, against the number of input bits n, on a logarithmic scale: a straight line that climbs one decade for every 3.3 bits. The 4-bit adder with 9 input bits needs 512 vectors. The 32-bit adder with 65 input bits needs about 3.7 times 10 to the 19 vectors, more than a million years at a million vectors per second.');
    // grid and axes
    for (let d = 0; d <= 21; d += 3) {
      s += '<line x1="' + x0 + '" y1="' + Y(d) + '" x2="' + x1 + '" y2="' + Y(d) + '" style="stroke:var(--c-grid);stroke-width:1"/>';
      s += raw(x0 - 8, Y(d) + 5, d ? pow(d) : '1', { anchor: 'end', size: 14, col: C.mut });
    }
    for (let n = 0; n <= nMax; n += 10) {
      s += '<line x1="' + X(n) + '" y1="' + y0 + '" x2="' + X(n) + '" y2="' + y1 + '" style="stroke:var(--c-grid);stroke-width:1"/>';
      s += S.lbl(X(n), y0 + 20, String(n), { anchor: 'middle', size: 13, col: C.mut });
    }
    s += S.wire([[x0, y1 - 6], [x0, y0], [x1 + 6, y0]], { col: C.ink, w: 1.6 });
    s += S.lbl(x0 - 8, y1 - 14, 'vectors', { anchor: 'end', size: 12.5, w: 600 });
    s += S.lbl((x0 + x1) / 2, y0 + 40, 'input bits n', { anchor: 'middle', size: 12.5, w: 600 });
    // computer time at a million vectors per second
    s += S.lbl(x1 + 14, y1 - 14, 'computer time at a', { size: 12.5, w: 600, col: C.an }) + S.lbl(x1 + 14, y1 + 2, 'million vectors a second', { size: 12.5, w: 600, col: C.an });
    [['1 second', rate], ['1 year', rate * year], ['1 million years', rate * year * 1e6]].forEach(([name, v]) => {
      s += '<line x1="' + x0 + '" y1="' + Y(lg(v)) + '" x2="' + (x1 + 8) + '" y2="' + Y(lg(v)) + '" style="stroke:' + C.an + ';stroke-width:1.4;stroke-dasharray:5 4"/>';
      s += S.lbl(x1 + 14, Y(lg(v)) + 4.5, name, { size: 12.5, col: C.an });
    });
    // the line 2^n, computed
    const pts = [];
    for (let n = 0; n <= nMax; n += 1) pts.push([X(n), Y(n * lg(2))]);
    s += S.wire(pts, { col: C.acc, w: 2.4 });
    s += raw(X(38), Y(38 * lg(2)) + 24, '2' + sup('n') + ' vectors', { w: 700, size: 15, col: C.acc });
    // the two adders of the example
    s += S.dot(X(9), Y(lg(v9)), { r: 4.6, col: C.acc }) + S.dot(X(65), Y(lg(v65)), { r: 4.6, col: C.acc });
    s += S.lbl(X(9) + 12, Y(lg(v9)) + 10, '4-bit adder, n = 9: ' + v9 + ' vectors', { size: 14, w: 600 });
    s += raw(X(65) - 12, Y(lg(v65)) - 8, '32-bit adder, n = 65: ' + sig2(v65) + ' vectors', { anchor: 'end', w: 600, size: 14 });
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 10. three ways to choose vectors */
  F.vectors = () => once('vectors', () => {
    const N = 200;
    const draws = (r) => { const out = []; for (let k = 0; k < N; k++) out.push([+at(r, 'a', k * 10), +at(r, 'b', k * 10)]); return out; };
    const distinct = (list) => { const seen = {}; return list.filter(([a, b]) => (seen[a * 16 + b] ? false : (seen[a * 16 + b] = true))); };
    const rv = distinct(draws(run('rand-v', [{ name: 'tb', text: SRC.randVlog }], 'verilog', N * 10)));
    const rl = distinct(draws(run('rand-vhdl', [{ name: 'tb', text: SRC.randVhdl }], 'vhdl', N * 10)));
    const directed = [[0, 0], [15, 15], [15, 1], [1, 15], [15, 0], [0, 15], [8, 8], [7, 1]];
    const cs = 11.5, G = cs * 16, gy = 58;
    let s = S.open(720, 318, 'The 256 pairs of the adder inputs a and b as a 16 by 16 grid, three times. Exhaustive: every cell is tested. Directed: ' + directed.length + ' cells chosen by hand, the corners and the carries. Random: the ' + N + ' draws of the Verilog listing reach ' + rv.length + ' of the 256 cells; the LFSR of the VHDL listing reaches ' + rl.length + '.');
    const grid = (gx, cells, full) => {
      let g = '<rect x="' + gx + '" y="' + gy + '" width="' + G + '" height="' + G + '" style="fill:var(--c-panel)"/>';
      if (full) g += '<rect x="' + gx + '" y="' + gy + '" width="' + G + '" height="' + G + '" style="fill:' + C.acc + ';fill-opacity:0.8"/>';
      else cells.forEach(([a, b]) => { g += '<rect x="' + n1(gx + a * cs) + '" y="' + n1(gy + (15 - b) * cs) + '" width="' + cs + '" height="' + cs + '" style="fill:' + C.acc + ';fill-opacity:0.8"/>'; });
      let d = '';
      for (let i = 1; i < 16; i++) d += 'M' + n1(gx + i * cs) + ' ' + gy + 'V' + (gy + G) + 'M' + gx + ' ' + n1(gy + i * cs) + 'H' + (gx + G);
      g += '<path d="' + d + '" style="fill:none;stroke:var(--c-sim-bg);stroke-width:1;opacity:0.9"/>';
      g += '<rect x="' + gx + '" y="' + gy + '" width="' + G + '" height="' + G + '" style="fill:none;stroke:' + C.ink + ';stroke-width:1.6"/>';
      // axes: a to the right, b upward
      g += S.lbl(gx + cs / 2, gy + G + 16, '0', { anchor: 'middle', size: 12, mono: true, col: C.mut }) + S.lbl(gx + G - cs / 2, gy + G + 16, '15', { anchor: 'middle', size: 12, mono: true, col: C.mut });
      g += S.lbl(gx + G / 2, gy + G + 16, 'a', { anchor: 'middle', size: 12.5, w: 700, mono: true });
      g += S.lbl(gx - 7, gy + G - cs / 2 + 4, '0', { anchor: 'end', size: 12, mono: true, col: C.mut }) + S.lbl(gx - 7, gy + cs / 2 + 4, '15', { anchor: 'end', size: 12, mono: true, col: C.mut });
      g += S.lbl(gx - 7, gy + G / 2 + 4, 'b', { anchor: 'end', size: 12.5, w: 700, mono: true });
      return g;
    };
    const head = (gx, title, sub) => S.title(gx + G / 2, 22, title) + S.note(gx + G / 2, 42, sub, { anchor: 'middle' });
    const foot = (gx, l1, l2, col) => S.lbl(gx + G / 2, gy + G + 40, l1, { anchor: 'middle', size: 12.5, w: 600, col: col || C.ink }) + S.note(gx + G / 2, gy + G + 58, l2, { anchor: 'middle' });
    const gxs = [40, 272, 504];
    s += head(gxs[0], 'Exhaustive', 'all 256 pairs') + grid(gxs[0], null, true) + foot(gxs[0], 'every case is tested', 'a pass proves the adder');
    s += head(gxs[1], 'Directed', directed.length + ' pairs chosen by hand') + grid(gxs[1], directed);
    // name four of the directed cases
    [[0, 0, '0 + 0', 1], [15, 15, '15 + 15', -1], [15, 1, '15 + 1', -1], [1, 15, '1 + 15', 1]].forEach(([a, b, text, side]) => {
      const cx = gxs[1] + (a + 0.5) * cs, cy = gy + (15 - b + 0.5) * cs;
      const w = text.length * 7.3 + 8, x = side > 0 ? cx + cs / 2 + 4 : cx - cs / 2 - 4 - w;
      s += '<rect x="' + n1(x) + '" y="' + n1(cy - 9) + '" width="' + n1(w) + '" height="18" rx="3" style="fill:var(--c-sim-bg)"/>';
      s += S.sig(x + w / 2, cy + 4.3, text, { anchor: 'middle', size: 12 });
    });
    s += '<rect x="' + gxs[1] + '" y="' + gy + '" width="' + G + '" height="' + G + '" style="fill:none;stroke:' + C.ink + ';stroke-width:1.6"/>';
    s += foot(gxs[1], 'the corners and the carries', 'nothing in between is tried');
    s += head(gxs[2], 'Random', N + ' draws from a seed') + grid(gxs[2], rv) + foot(gxs[2], rv.length + ' of the 256 pairs are reached', 'the LFSR listing reaches ' + rl.length);
    return s + S.close();
  });

  /* ------------------------------------------------------------------ 11. from FAIL to the bug */
  F.debug = () => once('debug', () => {
    const ex = H.example('counter4');
    const r = run('debug', [{ name: 'design', text: SRC.noEnable }, { name: 'tb', text: ex.vhdl.tb }], 'vhdl', ex.time);
    const fails = r.msgs.filter((m) => m.fail);
    const first = fails[0];
    const edge = rises(r, 'clk').filter((t) => t <= first.t).pop(); // the clock edge before the first failure
    const ta = edge - 25, tb = edge + 35;
    const m = /count is (\d+), expected (\d+)/.exec(first.text) || [];
    const got = m[1] || at(r, 'count', first.t), want = m[2] || '?';
    const held = at(r, 'count', edge - 0.001), en = at(r, 'en', edge - 0.001);
    let s = S.open(720, 330, 'Debugging a counter that ignores its enable. The console shows ' + fails.length + ' FAIL lines; the first is at ' + first.t + ' ns: ' + first.text + '. In the waveform the cursor stands at ' + first.t + ' ns, where count is ' + got + '. One clock edge earlier, at ' + edge + ' ns, en was ' + en + ' and count was ' + held + ', so the count should not have changed.');
    // the console, from the top
    const shown = fails.slice(0, 3).map((f) => f.t + ' ns  ' + f.text);
    if (fails.length > 3) shown.push('… and ' + (fails.length - 3) + ' more');
    const cl = S.listing(20, 14, shown, { title: 'Console', w: 336, hi: { 0: C.acc }, col: { 0: C.bad, 1: C.bad, 2: C.bad, 3: C.mut } });
    s += cl.svg + badge(cl.x1 - 20, cl.mid(0), 1);
    // the steps
    const step = (y, n, l1, l2) => badge(386, y - 4.5, n) + S.lbl(404, y, l1, { size: 13, w: 600 }) + (l2 ? S.note(404, y + 18, l2) : '');
    s += step(34, 1, 'Start at the first failure, at ' + first.t + ' ns.', 'The later ones follow from it.');
    s += step(76, 2, 'Put the cursor there: count is ' + got + ',', 'and the checker expects ' + want + '.');
    s += step(118, 3, 'Go back one clock edge, to ' + edge + ' ns:', 'en was ' + en + ', so count should have stayed ' + held + '.');
    // the waveform around the failure
    const wv = waves({
      x0: 110, y: 168, t0: ta, t1: tb, P: 9.6, rowH: 40, amp: 10,
      rows: [
        { name: 'clk', kind: 'bit', ch: hist(r, 'clk'), col: C.clk },
        { name: 'en', kind: 'bit', ch: hist(r, 'en') },
        { name: 'count', kind: 'bus', ch: hist(r, 'count'), col: C.acc, colOf: (g) => (g.a >= edge ? C.bad : null), gap: 8 },
      ],
    });
    s += wv.svg;
    s += '<line x1="' + wv.X(edge) + '" y1="172" x2="' + wv.X(edge) + '" y2="' + (wv.bot + 8) + '" style="stroke:' + C.acc + ';stroke-width:1.6;stroke-dasharray:4 4"/>';
    // the cursor, broken where it would cross the value
    s += S.wire([[wv.X(first.t), 172], [wv.X(first.t), wv.hi(2) - 3]], { col: C.an, w: 2 }) + S.wire([[wv.X(first.t), wv.lo(2) + 3], [wv.X(first.t), wv.bot + 8]], { col: C.an, w: 2 });
    s += badge(wv.X(edge), 160, 3) + badge(wv.X(first.t), 160, 2);
    s += S.lbl(wv.X(first.t) + 16, 164.5, 'cursor', { size: 12.5, w: 600, col: C.an });
    s += S.dot(wv.X(edge), n1(en === '1' ? wv.hi(1) : wv.lo(1)), { r: 3.8, col: C.acc });
    s += S.sig(wv.X(edge) - 8, (en === '1' ? wv.hi(1) - 7 : wv.lo(1) + 17), 'en = ' + en, { anchor: 'end', col: C.acc });
    s += axis(wv.X, wv.bot + 8, ta, tb, 10);
    return s + S.close();
  });
})();
