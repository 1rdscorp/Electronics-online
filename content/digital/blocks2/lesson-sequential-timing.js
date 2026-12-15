/* Sequential logic — lesson: Setup, hold and metastability */
(function () {
  'use strict';
  const R = String.raw;
  const SV = EL.regKit.svg;

  /* The timing budget of one clock period, and the hold check at the same edge. */
  function budgetSvg(narrow) {
    const W = narrow ? 360 : 600, H = narrow ? 252 : 236;
    let s = SV.open(W, H, 'Timing budget: the clock period is split into clock-to-Q delay, the longest logic delay, slack and setup time. Below, the hold check compares the fastest arrival with the hold time after the same edge');
    const xL = narrow ? 20 : 70, xC = narrow ? 340 : 540, ns = (xC - xL) / 10; // 10 ns period
    const X = (t) => xL + t * ns;
    const yS = 58, yH = narrow ? 144 : 130; // tops of the setup and hold bars
    const seg = (a, b, y, h, fill, label, col) =>
      SV.rect(X(a), y, X(b) - X(a), h, { r: 3, fill, col: col || 'var(--c-ink)', w: 1.4 }) +
      (label ? SV.text((X(a) + X(b)) / 2, y + h / 2 + 4, label, { anchor: 'middle', size: 11.5, w: 700, col: col || 'var(--c-ink)' }) : '');
    // edges
    [[0, 'launch edge at FF₁', narrow ? 'start' : 'middle'], [10, 'next edge at FF₂', narrow ? 'end' : 'middle']].forEach(([t, l, anchor]) => {
      s += SV.line([[X(t), 30], [X(t), yH + 66]], { col: 'var(--c-muted)', dash: '5 4' });
      s += SV.text(X(t) + (narrow ? (t ? 4 : -4) : 0), 22, l, { anchor, size: 11, w: 600, col: 'var(--c-muted)' });
    });
    if (narrow) s += SV.text(X(0) + 6, yS - 8, 'setup check', { size: 12, w: 700 });
    else s += SV.text(14, 76, 'setup', { size: 12, w: 700 }) + SV.text(14, 90, 'check', { size: 12, w: 700 });
    s += seg(0, 1, yS, 32, 'var(--c-panel)', 't_{cq}');
    s += seg(1, 7, yS, 32, 'var(--c-digital);fill-opacity:0.16', 'longest logic path', 'var(--c-digital)');
    s += seg(7, 9, yS, 32, 'var(--c-good);fill-opacity:0.18', 'slack', 'var(--c-good)');
    s += seg(9, 10, yS, 32, 'var(--c-warn);fill-opacity:0.22', 't_{su}', 'var(--c-warn)');
    s += SV.arrow(X(5) - 50, 106, X(0) + 2, 106, { col: 'var(--c-ink)', w: 1.3 }) + SV.arrow(X(5) + 50, 106, X(10) - 2, 106, { col: 'var(--c-ink)', w: 1.3 });
    s += SV.text(X(5), 110, 'clock period T', { anchor: 'middle', size: 11.5, w: 700 });
    // hold
    if (narrow) s += SV.text(X(0) + 6, yH - 8, 'hold check', { size: 12, w: 700 });
    else s += SV.text(14, 148, 'hold', { size: 12, w: 700 }) + SV.text(14, 162, 'check', { size: 12, w: 700 });
    s += seg(0, 0.5, yH, 32, 'var(--c-warn);fill-opacity:0.22', '', 'var(--c-warn)');
    s += SV.text(X(0.25), yH + 50, 't_{h}', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-warn)' });
    s += seg(0.5, narrow ? 3 : 2.6, yH, 32, 'var(--c-good);fill-opacity:0.18', 'hold slack', 'var(--c-good)');
    const xa = X(narrow ? 3 : 2.6), ar = narrow ? 30 : 60;
    s += SV.arrow(xa + ar, yH + 16, xa + 3, yH + 16, { col: 'var(--c-accent)', w: 1.6 });
    s += SV.text(xa + ar + 6, yH + 12, 'earliest new data at FF₂:', { size: 11, w: 600, col: 'var(--c-accent)' });
    s += SV.text(xa + ar + 6, yH + 27, narrow ? 't_{cq,min} + shortest path' : 't_{cq,min} + shortest logic path', { size: 11, w: 600, col: 'var(--c-accent)' });
    if (narrow) {
      s += SV.text(W / 2, H - 26, 'The hold check compares two times after the', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
      s += SV.text(W / 2, H - 11, 'same edge — T does not appear in it.', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    } else s += SV.text(X(5), 218, 'The hold check compares two times after the same edge — T does not appear in it.', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    return s + '</svg>';
  }

  /* Two-flip-flop synchronizer. */
  function syncSvg(narrow) {
    const W = narrow ? 360 : 600, H = narrow ? 238 : 178;
    let s = SV.open(W, H, 'A two-flip-flop synchronizer: the asynchronous input enters flip-flop 1, whose output goes straight into flip-flop 2, whose output feeds the synchronous logic. Both flip-flops share the system clock');
    const box = (x, name) => {
      let b = SV.rect(x, 40, 70, 74, { r: 6 });
      b += SV.text(x + 7, 62, 'D', { size: 12, w: 700 }) + SV.text(x + 63, 62, 'Q', { size: 12, w: 700, anchor: 'end' });
      b += SV.line([[x, 91], [x + 10, 98], [x, 105]]);
      b += SV.text(x + 35, 32, name, { anchor: 'middle', size: 12, w: 700, col: 'var(--c-muted)' });
      return b;
    };
    const f1 = narrow ? 76 : 160, f2 = narrow ? 226 : 330;
    const lab = (x, y, a, b2, o) => SV.text(x, y, a, o) + SV.text(x, y + 14, b2, o);
    s += lab(narrow ? 4 : 14, narrow ? 28 : 52, 'asynchronous', 'input', { size: 11.5, w: 700, col: 'var(--c-analog)' });
    s += SV.line([[narrow ? 4 : 100, 58], [f1, 58]], { col: 'var(--c-analog)' });
    s += box(f1, 'FF₁') + box(f2, 'FF₂');
    s += SV.line([[f1 + 70, 58], [f2, 58]], { col: 'var(--c-warn)' });
    if (narrow) s += lab((f1 + 70 + f2) / 2, 38, 'may be', 'undecided', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-warn)' });
    else s += SV.text(280, 50, 'may be undecided', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-warn)' });
    if (narrow) {
      s += SV.line([[f2 + 70, 58], [318, 58], [318, 150]], { col: 'var(--c-good)' });
      s += SV.rect(262, 150, 94, 44, { r: 8, fill: 'var(--c-good);fill-opacity:0.12', col: 'var(--c-good)' });
      s += lab(309, 168, 'synchronous', 'logic', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-good)' });
    } else {
      s += SV.line([[400, 58], [462, 58]], { col: 'var(--c-good)' });
      s += SV.rect(462, 36, 124, 46, { r: 8, fill: 'var(--c-good);fill-opacity:0.12', col: 'var(--c-good)' });
      s += lab(524, 56, 'synchronous', 'logic', { anchor: 'middle', size: 11.5, w: 700, col: 'var(--c-good)' });
    }
    const cx = narrow ? 40 : 100;
    s += SV.line([[cx, 144], [f2 - 20, 144]], { col: 'var(--c-muted)' }) + SV.text(cx - 4, 148, 'CLK', { anchor: 'end', size: 12, w: 700, col: 'var(--c-muted)' });
    s += SV.line([[f1 - 20, 144], [f1 - 20, 98], [f1, 98]], { col: 'var(--c-muted)' }) + SV.dot(f1 - 20, 144, { col: 'var(--c-muted)' });
    s += SV.line([[f2 - 20, 144], [f2 - 20, 98], [f2, 98]], { col: 'var(--c-muted)' });
    if (narrow) {
      s += SV.text(W / 2, H - 22, 'FF₂ samples one clock period later. With no logic', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
      s += SV.text(W / 2, H - 7, 'between them, all of that period is settling time.', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    } else {
      s += SV.text((f1 + f2) / 2 - 20, 136, '≈ one clock period to settle', { anchor: 'middle', size: 10.5, w: 600, col: 'var(--c-muted)' });
      s += SV.text(300, 170, 'No logic between FF₁ and FF₂ — every nanosecond of the period is resolution time.', { anchor: 'middle', size: 11, w: 500, col: 'var(--c-muted)' });
    }
    return s + '</svg>';
  }

  /* A bouncing push-button and the debounced signal. */
  function bounceSvg(narrow) {
    const W = narrow ? 360 : 600, H = 182;
    let s = SV.open(W, H, 'Timing diagram of a push button: the raw contact signal bounces for a few milliseconds after it is pressed and released; the debounced output changes once, 10 milliseconds after the bouncing stops');
    const x0 = narrow ? 14 : 120, x1 = narrow ? 346 : 584, T0 = 0, T1 = 90;
    const X = (t) => x0 + ((t - T0) / (T1 - T0)) * (x1 - x0);
    const row = (yHi, yLo, pts, col) => {
      const p = [];
      let v = pts[0][1];
      p.push([X(T0), v ? yHi : yLo]);
      pts.slice(1).forEach(([t, nv]) => {
        p.push([X(t), v ? yHi : yLo]);
        p.push([X(t), nv ? yHi : yLo]);
        v = nv;
      });
      p.push([X(T1), v ? yHi : yLo]);
      return SV.line(p, { col, w: 2 });
    };
    const raw = [[0, 1], [10, 0], [10.6, 1], [11.4, 0], [11.9, 1], [12.7, 0], [13.1, 1], [13.6, 0], [60, 1], [60.5, 0], [61.3, 1], [61.8, 0], [62.4, 1]];
    // row names: at the left, or inside the low (pressed) part of each trace on narrow screens
    if (narrow) s += SV.text(X(37), 66, 'switch (pull-up, active low)', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-analog)' });
    else s += SV.text(14, 52, 'switch', { size: 12, w: 700, col: 'var(--c-analog)' }) + SV.text(14, 67, '(pull-up, active low)', { size: 10.5, w: 500, col: 'var(--c-muted)' });
    s += row(40, 72, raw, 'var(--c-analog)');
    s += narrow ? SV.text(X(48), 130, 'debounced', { anchor: 'middle', size: 11, w: 700, col: 'var(--c-digital)' }) : SV.text(14, 120, 'debounced', { size: 12, w: 700, col: 'var(--c-digital)' });
    s += row(104, 136, [[0, 1], [23.6, 0], [72.4, 1]], 'var(--c-digital)');
    // brackets
    const br = (a, b, y, label, col) =>
      SV.line([[X(a), y - 4], [X(a), y + 4]], { col, w: 1.3 }) + SV.line([[X(b), y - 4], [X(b), y + 4]], { col, w: 1.3 }) + SV.line([[X(a), y], [X(b), y]], { col, w: 1.3 }) +
      SV.text((X(a) + X(b)) / 2, y - 6, label, { anchor: 'middle', size: 10.5, w: 600, col });
    s += br(10, 13.6, 30, 'bounce', 'var(--c-analog)');
    s += br(13.6, 23.6, 92, 'stable for 10 ms', 'var(--c-digital)');
    s += br(62.4, 72.4, 92, 'stable for 10 ms', 'var(--c-digital)');
    // axis
    s += SV.line([[x0, 152], [x1, 152]], { col: 'var(--c-line)', w: 1 });
    for (let t = 0; t <= 90; t += 10) s += SV.line([[X(t), 149], [X(t), 155]], { col: 'var(--c-muted)', w: 1 }) + SV.text(X(t), 170, String(t), { anchor: 'middle', size: 10, w: 500, col: 'var(--c-muted)' });
    s += SV.text(x1, 182 - 1, 'ms', { anchor: 'end', size: 10, w: 500, col: 'var(--c-muted)' });
    return s + '</svg>';
  }

  EL.lesson({
    id: 'sequential-timing',
    subcategory: 'sequential',
    title: 'Setup, hold and metastability',
    summary: 'Why every synchronous circuit has a speed limit and a second, frequency-independent hold check: clock-to-Q, setup and hold times, the register-to-register timing budget, slack and clock skew, then metastability, MTBF, the two-flip-flop synchronizer and switch debouncing.',
    level: 'intermediate',
    minutes: 55,
    objectives: [
      'Use clock-to-Q delay, setup time and hold time to check a register-to-register path',
      R`Calculate the minimum clock period, $f_{max}$ and the setup and hold slack, including clock skew`,
      'Explain why a hold violation cannot be fixed by slowing the clock, and how it is fixed instead',
      'Describe metastability and explain how a two-flip-flop synchronizer makes failures extremely rare',
      'Bring a bouncing push-button safely into a clocked design',
    ],
    references: [
      { book: 'brown', where: 'Chapter 5, section 5.15 Timing Analysis of Flip-flop Circuits (5.15.1 Timing Analysis with Clock Skew); Chapter 7, section 7.8 Clock Synchronization and Timing Issues (7.8.1 Clock Distribution, 7.8.2 Flip-Flop Timing Parameters, 7.8.3 Asynchronous Inputs to Flip-Flops, 7.8.4 Switch Debouncing)' },
      { book: 'mano', where: 'Chapter 4, sections 4-9 Flip-Flop Timing, 4-10 Sequential Circuit Timing, 4-11 Asynchronous Interactions and 4-12 Synchronization and Metastability' },
      { book: 'hwang', where: 'Chapter 6, section 6.11 Timing Issues' },
      { book: 'kleitz', where: 'Chapter 11, Practical Considerations for Digital Design (11-1 Flip-Flop Time Parameters, 11-4 Switch Debouncing)' },
      { book: 'maini', where: 'Chapter 10, Flip-Flops and Related Devices (10.9 Flip-Flop Timing Parameters)' },
      { book: 'scherz', where: 'Chapter 12, Digital Electronics (12.6.6 Practical Timing Considerations with Flip-Flops)' },
    ],
    tags: ['setup time', 'hold time', 'clock-to-Q', 'slack', 'f_max', 'clock skew', 'metastability', 'MTBF', 'synchronizer', 'debouncing', 'timing analysis'],
    blocks: [
      {
        type: 'text',
        md:
          'In a synchronous circuit every bit lives a simple life: a clock edge releases it from one [[Flip-flop|flip-flop]], it runs through some combinational logic, and the **next** clock edge catches it in another flip-flop. Think of a relay race in which every runner must reach the next handover point before the starting gun fires again — and must not arrive so early that they knock the baton out of the hand of the runner still waiting there.\n\n' +
          'Those two conditions are the **setup check** (not too slow) and the **hold check** (not too fast). The [flip-flops lesson](#lesson-flip-flops) introduced them briefly; here we work with them the way timing tools do, then look at what happens when the rules are broken by signals that do not follow our clock at all.',
      },
      { type: 'text', md: '## Three numbers per flip-flop' },
      {
        type: 'table',
        caption: 'The timing parameters of an edge-triggered flip-flop (typical values for a modern FPGA are fractions of a nanosecond)',
        head: ['Parameter', 'Meaning', 'Measured'],
        rows: [
          ['[[Setup time]] $t_{su}$', 'D must be stable this long **before** the active edge', 'before the edge'],
          ['[[Hold time]] $t_h$', 'D must stay stable this long **after** the edge', 'after the edge'],
          ['[[Clock-to-Q delay]] $t_{cq}$', 'time from the edge until Q shows the new value; data sheets give a minimum $t_{cq,min}$ and a maximum $t_{cq,max}$', 'after the edge'],
        ],
      },
      {
        type: 'text',
        md: 'Combinational logic also has two delays that matter: the **longest** path $t_{logic,max}$ (the last output to settle — the propagation delay, see [gate timing](#lesson-gate-timing)) and the **shortest** path $t_{logic,min}$ (the first output to start changing — the contamination delay). The setup check uses the maximum delays, the hold check the minimum ones.',
      },
      { type: 'text', md: '## The setup check: is the clock slow enough?' },
      {
        type: 'text',
        md:
          'Follow one [[Register-to-register path|register-to-register path]]: flip-flop FF₁ launches new data at a clock edge, the logic computes, and FF₂ must capture the result at the **next** edge, one clock period $T$ later. The data needs $t_{cq}$ to leave FF₁ and $t_{logic,max}$ to get through the slowest path, and then it must wait at FF₂’s input for $t_{su}$ before the edge. Whatever time is left over is the **[[Slack|slack]]**:',
      },
      {
        type: 'formula',
        tex: R`T \ge t_{cq} + t_{logic,max} + t_{su} \qquad \text{setup slack} = T - (t_{cq} + t_{logic,max} + t_{su})`,
        caption: 'Setup check for one register-to-register path (no clock skew)',
        where: [['T', 'clock period'], ['t_{cq}', 'clock-to-Q delay of the launching flip-flop (maximum)'], ['t_{logic,max}', 'delay of the slowest logic path'], ['t_{su}', 'setup time of the capturing flip-flop']],
      },
      {
        type: 'figure',
        svg: budgetSvg(false),
        svgNarrow: budgetSvg(true),
        caption: 'One clock period as a budget. The setup check (top) fills the period with $t_{cq}$, the slowest logic path and $t_{su}$; positive slack is left over. The hold check (bottom) looks at the same edge: the fastest new data must arrive after the hold time has ended.',
      },
      {
        type: 'text',
        md:
          'A real design has thousands of such paths. The one with the least slack — usually the longest logic path — limits the whole circuit and is called the [[Critical path|critical path]] (the same idea as in the [gate timing lesson](#lesson-gate-timing), now measured between flip-flops). The highest safe clock frequency follows from it:',
      },
      {
        type: 'formula',
        tex: R`f_{max} = \frac{1}{T_{min}} = \frac{1}{t_{cq} + t_{logic,max} + t_{su}}`,
        caption: 'Maximum clock frequency, set by the slowest register-to-register path',
        where: [['T_{min}', 'smallest clock period with zero setup slack']],
      },
      {
        type: 'example',
        title: 'Checking a path at two clock frequencies',
        problem: 'A path has $t_{cq} = 0.6\\text{ ns}$, a slowest logic path of $4.2\\text{ ns}$ and $t_{su} = 0.5\\text{ ns}$. What is $f_{max}$? What is the setup slack at 150 MHz and at 200 MHz?',
        steps: [
          '$T_{min} = 0.6 + 4.2 + 0.5 = 5.3\\text{ ns}$, so $f_{max} = 1/5.3\\text{ ns} \\approx 189\\text{ MHz}$.',
          'At 150 MHz, $T = 6.67\\text{ ns}$: slack $= 6.67 - 5.3 = +1.37\\text{ ns}$ ✓.',
          'At 200 MHz, $T = 5\\text{ ns}$: slack $= 5 - 5.3 = -0.3\\text{ ns}$ ✗ — the data arrives 0.3 ns too late and FF₂ may capture the old value or go metastable.',
        ],
        answer: '$f_{max} \\approx 189\\text{ MHz}$; slack +1.37 ns at 150 MHz, −0.3 ns (a violation) at 200 MHz.',
      },
      {
        type: 'callout',
        kind: 'tip',
        title: 'Too slow? Pipeline it',
        md: 'If the slowest path cannot be made faster, split it in two with an extra register in the middle. Each half now has a whole clock period, so the clock can almost double. The result appears one clock later (more *latency*), but a new result still comes out every clock — the trick behind every fast processor and FPGA design.',
      },
      { type: 'text', md: '## The hold check: is the fastest path slow enough?' },
      {
        type: 'text',
        md:
          'The same edge that makes FF₂ capture its input also makes FF₁ launch new data. FF₂ needs its input to stay put for $t_h$ after the edge. If the new data from FF₁ races through a **short** logic path and arrives before $t_h$ has passed, it overwrites the value FF₂ was supposed to capture. Both times are measured from the same edge, so the clock period does not appear:',
      },
      {
        type: 'formula',
        tex: R`t_{cq,min} + t_{logic,min} \ge t_h \qquad \text{hold slack} = t_{cq,min} + t_{logic,min} - t_h`,
        caption: 'Hold check for one register-to-register path (no clock skew)',
        where: [['t_{cq,min}', 'fastest clock-to-Q delay of the launching flip-flop'], ['t_{logic,min}', 'delay of the fastest logic path'], ['t_h', 'hold time of the capturing flip-flop']],
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'A hold violation cannot be fixed by slowing the clock',
        md: 'Setup problems disappear at a lower clock frequency; hold problems do not, because $T$ is not in the hold check. A chip with a hold violation fails at **every** frequency. The fix is in the hardware: add delay (buffers) to the short path or reduce the clock skew. Timing tools insert such buffers automatically.',
      },
      { type: 'text', md: '## Clock skew' },
      {
        type: 'text',
        md:
          'So far both flip-flops saw the clock edge at the same moment. In reality the clock travels through wires and buffers, and it reaches different flip-flops at slightly different times. The difference is the **[[Clock skew|clock skew]]**; here $t_{skew}$ = (arrival of the clock at the capturing FF₂) − (arrival at the launching FF₁).\n\n' +
          'A **positive** skew moves FF₂’s capturing edge later. That gives the slow path extra time (good for setup) but also keeps FF₂ waiting longer for the hold time to end while the fast data is already coming (bad for hold). A negative skew does the opposite.',
      },
      {
        type: 'formula',
        tex: R`T \ge t_{cq} + t_{logic,max} + t_{su} - t_{skew} \\ t_{cq,min} + t_{logic,min} \ge t_h + t_{skew}`,
        caption: 'Setup check (top) and hold check (bottom) with clock skew',
        where: [['t_{skew}', 'clock arrival at the capturing flip-flop minus clock arrival at the launching flip-flop']],
      },
      {
        type: 'sim',
        id: 'timing-budget',
        caption: 'The timing budget of one path. The slow and fast fronts race from FF₁ to FF₂ while the timing diagram marks the setup window before the capturing edge and the hold window after the edge that launched the data, as FF₂ sees it. Use the presets: make the clock too fast, then add a late clock at FF₂ and watch the hold slack go negative — and stay negative at any clock period.',
      },
      {
        type: 'example',
        title: 'A shift register that fails at every speed',
        problem: 'In a shift register each flip-flop drives the next one directly (no logic, $t_{logic,min} = 0$). The flip-flops have $t_{cq,min} = 0.3\\text{ ns}$ and $t_h = 0.1\\text{ ns}$. Check the hold time without skew, and with a clock that arrives $0.5\\text{ ns}$ later at the capturing flip-flop.',
        steps: [
          'No skew: hold slack $= 0.3 + 0 - 0.1 = +0.2\\text{ ns}$ ✓.',
          'With $t_{skew} = 0.5\\text{ ns}$: hold slack $= 0.3 + 0 - 0.1 - 0.5 = -0.3\\text{ ns}$ ✗.',
          'The new bit from the previous stage arrives 0.3 ns after the edge, but the capturing flip-flop’s own edge only comes 0.5 ns after that edge, and it still needs its old input for 0.1 ns more. The bit runs through two stages in one clock.',
          'Fix: route the clock so that it reaches the stages in the opposite order, or add at least 0.3 ns of buffer delay between the stages.',
        ],
        answer: '+0.2 ns without skew (fine); −0.3 ns with 0.5 ns of skew — a hold violation at any clock frequency.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'A path fails its hold check. Which change fixes it?',
          choices: [
            'Adding a buffer delay in the logic path between the two flip-flops',
            'Lowering the clock frequency',
            'Raising the clock frequency',
            'Using a flip-flop with a shorter setup time',
          ],
          answer: 0,
          explain: 'The hold check $t_{cq,min} + t_{logic,min} \\ge t_h + t_{skew}$ contains no clock period, so frequency changes do nothing. Making the fastest path **slower** (or the skew smaller) is the fix.',
        },
      },
      { type: 'text', md: '## Metastability' },
      {
        type: 'text',
        md:
          'Timing analysis assumes that every input of a flip-flop comes from the same clock. A push button, a sensor, a serial line or a signal from a circuit with its own clock changes whenever it likes. Sooner or later it will change inside the setup/hold window, and then the flip-flop’s internal latch receives a push that is neither clearly 0 nor clearly 1.\n\n' +
          'The latch is two inverters in a loop: stable at 0, stable at 1, and *balanced* in between, like a ball on the top of a hill. A push close to the top leaves the output hanging near half the supply voltage for a while — the flip-flop is **[[Metastability|metastable]]** — until noise and the loop gain tip it to one side. The closer the push was to the balance point, the longer this takes; there is no upper limit, only a probability that shrinks **exponentially** with time: every extra time constant $\\tau$ of waiting divides the chance of still being undecided by $e \\approx 2.7$.',
      },
      {
        type: 'sim',
        id: 'metastability',
        params: { view: 'one' },
        caption: 'Move the data change Δ towards the clock edge. Outside the setup/hold window Q switches after the normal clock-to-Q delay; inside it, Q hangs near the middle before falling to 0 or 1. *Auto-sample with jitter* overlays many runs like an oscilloscope in persistence mode.',
      },
      {
        type: 'formula',
        tex: R`\text{MTBF} = \frac{e^{t_r/\tau}}{T_w \cdot f_{clk} \cdot f_{data}}`,
        caption: 'Mean time between synchronizer failures',
        where: [
          ['t_r', 'time the flip-flop is allowed to resolve before its output is used'],
          [R`\tau`, 'resolution time constant of the flip-flop (tens to hundreds of picoseconds)'],
          ['T_w', 'width of the window in which a data change can cause metastability'],
          ['f_{clk}, f_{data}', 'clock frequency and rate of input changes'],
        ],
      },
      {
        type: 'text',
        md: 'The formula reads: failures need an input change (rate $f_{data}$) that hits the window ($T_w f_{clk}$ is the fraction of time covered by windows) **and** stays undecided for longer than $t_r$. The [[MTBF]] is the average time between such events. Because $t_r$ sits in an exponent, a few extra nanoseconds of resolution time change the MTBF from seconds to longer than the age of the universe.',
      },
      { type: 'text', md: '## The two-flip-flop synchronizer' },
      {
        type: 'text',
        md:
          'We cannot prevent metastability, but we can wait for it to end. A **[[Synchronizer|synchronizer]]** samples the asynchronous signal with one flip-flop and then samples that flip-flop’s output with a second one, one clock later. The first flip-flop may go metastable; it then has almost a whole clock period to settle before the second one looks at it. Only the second flip-flop’s output is used by the rest of the circuit.',
      },
      {
        type: 'figure',
        svg: syncSvg(false),
        svgNarrow: syncSvg(true),
        caption: 'A two-flip-flop synchronizer. FF₁ may go metastable when the input changes near a clock edge; FF₂ samples it a full clock period later, by which time it has almost certainly settled.',
      },
      {
        type: 'example',
        title: 'How much does the second flip-flop buy?',
        problem: 'A flip-flop has $\\tau = 0.2\\text{ ns}$ and $T_w = 0.1\\text{ ns}$. The clock runs at 100 MHz and an asynchronous input changes about $10^6$ times per second. (a) Logic uses the flip-flop output directly, leaving $t_r = 2\\text{ ns}$. (b) A second flip-flop is added, leaving $t_r = 9\\text{ ns}$. Find the MTBF in both cases.',
        steps: [
          'Denominator: $T_w f_{clk} f_{data} = 10^{-10} \\cdot 10^{8} \\cdot 10^{6} = 10^{4}\\text{ s}^{-1}$.',
          '(a) $e^{2/0.2} = e^{10} \\approx 22026$ → MTBF $\\approx 2.2\\text{ s}$. The system fails every couple of seconds!',
          '(b) $e^{9/0.2} = e^{45} \\approx 3.5 \\times 10^{19}$ → MTBF $\\approx 3.5 \\times 10^{15}\\text{ s}$, about $10^{8}$ years.',
          'The extra 7 ns multiply the MTBF by $e^{7/0.2} = e^{35} \\approx 1.6 \\times 10^{15}$.',
        ],
        answer: 'About 2 seconds with one flip-flop, about a hundred million years with two.',
      },
      {
        type: 'keys',
        title: 'On the calculator: case (a), $e^{t_r/\\tau} \\div (T_w \\cdot f_{clk} \\cdot f_{data})$',
        calc: 'exp(2/0.2)/(0.1e-9*100e6*1e6)',
        unit: 's',
        caption: 'The exponent $t_r/\\tau$ is a ratio of two times, so both may stay in nanoseconds. Below the line $T_w$ must be in seconds: 0.1 ns is keyed as 0.1 × 10⁻⁹. For case (b) change the 2 into a 9; the display then shows about 3.49 × 10¹⁵.',
      },
      {
        type: 'sim',
        id: 'metastability',
        params: { view: 'sync' },
        caption: 'The synchronizer at work. In the traces the metastable time is hugely exaggerated so that events are visible; the bar chart uses real numbers. Change the clock frequency and the resolution constant τ and watch the MTBF of one, two and three flip-flops.',
      },
      {
        type: 'steps',
        title: 'Rules for crossing into a clock domain',
        items: [
          { title: 'Synchronize every asynchronous input once', md: 'Each signal from outside the clock domain goes through its own two-flip-flop synchronizer (three at very high clock rates), and the rest of the design uses only the synchronized copy.' },
          { title: 'No logic between the synchronizer flip-flops', md: 'Every gate between FF₁ and FF₂ eats resolution time, which costs MTBF exponentially.' },
          { title: 'Never synchronize the bits of a bus separately', md: 'Each bit may resolve differently, so a changing number can be read as a mixture of old and new bits. Pass multi-bit values with a handshake, a FIFO, or as [[Gray code]], where only one bit changes at a time.' },
          { title: 'Accept the latency', md: 'The synchronized signal arrives one or two clocks late. For a button, a sensor or a slow control line this does not matter.' },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'tf',
          q: 'Adding a second flip-flop to a synchronizer makes metastability impossible.',
          answer: false,
          explain: 'Nothing makes it impossible: the resolution time has no upper limit. The second flip-flop gives the first one about a whole clock period to settle, which makes failures exponentially rarer — typically from seconds to millions of years.',
        },
      },
      { type: 'text', md: '## Switch bounce and debouncing' },
      {
        type: 'text',
        md:
          'A push-button is the most common asynchronous input of all, and it has a second problem: **[[Switch bounce|contact bounce]]**. The metal contacts hit, spring apart and hit again several times over a few milliseconds, so one press looks like a burst of presses. The [latches lesson](#lesson-latches) shows a hardware fix with an SR latch and a changeover switch. In a clocked design the usual fix is **[[Debouncing|debouncing]]** in logic:\n\n' +
          '1. Pass the raw button through a two-flip-flop synchronizer.\n' +
          '2. Compare the synchronized input with the current debounced output. While they agree, keep a counter at zero.\n' +
          '3. While they differ, count clock cycles. Only when the input has been different for, say, 10 ms without interruption, copy it to the output.\n\n' +
          'Every bounce resets the counter, so the output changes exactly once per press and once per release.',
      },
      {
        type: 'figure',
        svg: bounceSvg(false),
        svgNarrow: bounceSvg(true),
        caption: 'A push-button with a pull-up resistor reads 0 while pressed. The raw contact bounces for a few milliseconds at each press and release; the debounced output changes once, 10 ms after the bouncing has stopped.',
      },
      {
        type: 'formula',
        tex: R`N = t_{stable} \cdot f_{clk} \qquad \text{counter bits} = \lceil \log_2 N \rceil`,
        caption: 'Size of the debounce counter',
        where: [['t_{stable}', 'how long the input must stay unchanged (longer than the worst bounce)'], ['N', 'number of clock cycles to count']],
      },
      {
        type: 'code',
        caption: 'A synchronizer and a counter debouncer. With a 50 MHz clock, 2¹⁹ cycles are about 10.5 ms.',
        variants: [
          { lang: 'vhdl', code:
            'library ieee;\n' +
            'use ieee.std_logic_1164.all;\n' +
            'use ieee.numeric_std.all;\n' +
            '\n' +
            'entity debounce is\n' +
            '  generic (N : positive := 19);\n' +
            '  port (\n' +
            '    clk       : in  std_logic;\n' +
            '    btn_async : in  std_logic;  -- raw button: asynchronous, bouncing\n' +
            '    btn       : out std_logic   -- clean level, synchronous to clk\n' +
            '  );\n' +
            'end entity;\n' +
            '\n' +
            'architecture rtl of debounce is\n' +
            '  signal s1, s2 : std_logic := \'0\';  -- two-flip-flop synchronizer\n' +
            '  signal cnt    : unsigned(N-1 downto 0) := (others => \'0\');\n' +
            '  signal clean  : std_logic := \'0\';\n' +
            'begin\n' +
            '  process (clk)\n' +
            '  begin\n' +
            '    if rising_edge(clk) then\n' +
            '      s1 <= btn_async;\n' +
            '      s2 <= s1;\n' +
            '      if s2 = clean then\n' +
            '        cnt <= (others => \'0\');  -- nothing new: counter stays at 0\n' +
            '      else\n' +
            '        cnt <= cnt + 1;          -- input differs: measure how long\n' +
            '        if cnt = 2**N - 1 then   -- all ones: stable long enough\n' +
            '          clean <= s2;           -- accept the new level\n' +
            '        end if;\n' +
            '      end if;\n' +
            '    end if;\n' +
            '  end process;\n' +
            '  btn <= clean;\n' +
            'end architecture;' },
          { lang: 'verilog', code:
            'module debounce #(parameter N = 19) (\n' +
            '  input  wire clk,\n' +
            '  input  wire btn_async,      // raw button: asynchronous and bouncing\n' +
            '  output reg  btn = 1\'b0     // clean level, synchronous to clk\n' +
            ');\n' +
            '  reg s1 = 1\'b0, s2 = 1\'b0;   // two-flip-flop synchronizer\n' +
            '  reg [N-1:0] cnt = 0;\n' +
            '  always @(posedge clk) begin\n' +
            '    s1 <= btn_async;\n' +
            '    s2 <= s1;\n' +
            '    if (s2 == btn) cnt <= 0;            // nothing new: keep the counter at 0\n' +
            '    else begin\n' +
            '      cnt <= cnt + 1\'b1;               // input differs: measure for how long\n' +
            '      if (&cnt) btn <= s2;              // all ones: stable long enough, accept\n' +
            '    end\n' +
            '  end\n' +
            'endmodule' },
        ],
      },
      {
        type: 'keypoints',
        items: [
          R`A flip-flop needs D stable $t_{su}$ before and $t_h$ after the edge; its output follows $t_{cq}$ after the edge.`,
          R`Setup check: $T \ge t_{cq} + t_{logic,max} + t_{su} - t_{skew}$. The path with the least slack is the critical path and sets $f_{max}$.`,
          R`Hold check: $t_{cq,min} + t_{logic,min} \ge t_h + t_{skew}$. It has no $T$ in it, so slowing the clock never fixes a hold violation.`,
          'Positive skew (capturing clock late) helps setup and hurts hold; buffers in short paths and careful clock trees fix hold problems.',
          'An input that changes inside the setup/hold window can leave a flip-flop metastable for an unbounded but exponentially unlikely time.',
          R`MTBF $= e^{t_r/\tau} / (T_w f_{clk} f_{data})$: a two-flip-flop synchronizer adds almost a clock period of $t_r$ and turns seconds into millions of years.`,
          'Debounce buttons in logic: synchronize, then accept a new level only after it has been stable for several milliseconds.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Which flip-flop parameter describes how long D must be stable **before** the clock edge?',
        choices: ['Setup time', 'Hold time', 'Clock-to-Q delay', 'Clock skew'],
        answer: 0,
        explain: 'Setup time comes before the edge, hold time after it; clock-to-Q is the output delay and skew is a property of the clock network.',
      },
      {
        type: 'numeric',
        q: 'A path has $t_{cq} = 0.5\\text{ ns}$, a slowest logic path of $3.0\\text{ ns}$ and $t_{su} = 0.5\\text{ ns}$, with no skew. What is $f_{max}$?',
        answer: 250e6,
        unit: 'Hz',
        tolerance: 0.01,
        calc: '1/(0.5e-9+3e-9+0.5e-9)',
        explain: '$T_{min} = 0.5 + 3.0 + 0.5 = 4\\text{ ns}$, so $f_{max} = 1/4\\text{ ns} = 250\\text{ MHz}$.',
      },
      {
        type: 'numeric',
        q: 'The clock period is 5 ns. A path has $t_{cq} = 0.7\\text{ ns}$, $t_{logic,max} = 3.6\\text{ ns}$ and $t_{su} = 0.4\\text{ ns}$. What is the setup slack?',
        answer: 0.3,
        unit: 'ns',
        tolerance: 0.02,
        calc: { expr: '5-(0.7+3.6+0.4)' },
        explain: 'Slack $= 5 - (0.7 + 3.6 + 0.4) = 0.3\\text{ ns}$ — positive, so the path meets timing.',
      },
      {
        type: 'tf',
        q: 'A hold-time violation can be fixed by lowering the clock frequency.',
        answer: false,
        explain: 'The hold check compares two times measured from the **same** clock edge; the clock period does not appear in it. Only more delay in the short path or less skew helps.',
      },
      {
        type: 'mcq',
        q: 'The clock reaches the capturing flip-flop 0.4 ns later than the launching flip-flop. What does this do to the two timing checks?',
        choices: [
          'Setup slack grows by 0.4 ns, hold slack shrinks by 0.4 ns',
          'Setup slack shrinks by 0.4 ns, hold slack grows by 0.4 ns',
          'Both slacks shrink by 0.4 ns',
          'Neither changes, because skew only affects the clock',
        ],
        answer: 0,
        explain: 'The capturing edge comes later, so the slow data has more time (setup improves) but the capturing flip-flop also needs its old input for longer while the fast data is already on its way (hold gets worse).',
      },
      {
        type: 'match',
        q: 'Match each term with its meaning.',
        pairs: [
          ['Clock-to-Q delay', 'time from the clock edge until the output changes'],
          ['Hold time', 'how long the input must stay stable after the edge'],
          ['Slack', 'time to spare in a timing check'],
          ['Clock skew', 'difference in clock arrival time between two flip-flops'],
        ],
        explain: 'These four numbers are all you need to check a register-to-register path.',
      },
      {
        type: 'multi',
        q: 'Which are good practice for bringing an asynchronous signal into a clocked design? Select all that apply.',
        choices: [
          'Pass it through two flip-flops in series before using it',
          'Put no logic between the two synchronizer flip-flops',
          'Synchronize each bit of a changing 8-bit counter value separately',
          'Use only the synchronized copy in the rest of the design',
        ],
        answer: [0, 1, 3],
        explain: 'A two-flip-flop chain with nothing in between gives the most resolution time. Bits of a bus synchronized separately can resolve differently and give a mixture of old and new bits, so buses need a handshake, a FIFO or Gray code.',
      },
      {
        type: 'order',
        q: 'Put the stages of a button input in a clocked design in order, from the button to the logic that uses it.',
        items: [
          'The raw, bouncing switch contact',
          'The first synchronizer flip-flop (may go metastable)',
          'The second synchronizer flip-flop',
          'The debounce counter that waits for a stable level',
          'The clean, synchronous button signal used by the design',
        ],
        explain: 'Synchronize first, so that the debounce logic only ever sees a signal that belongs to the clock domain; then filter out the bounces.',
      },
      {
        type: 'numeric',
        q: 'A synchronizer flip-flop has a resolution time constant $\\tau = 0.25\\text{ ns}$. Adding a second flip-flop gives it 8 ns more time to resolve. By roughly what factor does the MTBF increase? (Give the number, e.g. 1e12.)',
        answer: Math.exp(32),
        tolerance: 0.05,
        calc: 'exp(8/0.25)',
        explain: 'The MTBF grows by $e^{\\Delta t_r / \\tau} = e^{8/0.25} = e^{32} \\approx 7.9 \\times 10^{13}$.',
      },
      { type: 'gen', exercise: 'setup-slack' },
    ],
  });
})();
