/* Magnetism & Electromagnetism — lesson: Electromagnetic induction */
(function () {
  'use strict';
  const S = EL.magKit.svg;
  const fig = EL.magKit.fig;

  /** The worked example "A magnet into a coil": the flux ramps (given) or the voltage pulses (solved). */
  function faradaySvg(solved) {
    const b = fig(580, 262, solved
      ? 'Induced voltage against time for the two pushes: 10 volts for 50 milliseconds, or 50 volts for 10 milliseconds; both pulses have the same area'
      : 'Flux through the 250-turn coil against time: it rises from 0 to 2 milliwebers in 50 milliseconds for the slow push and in 10 milliseconds for the fast push');
    const C = b.C;
    const g = { x: 74, y: 36, w: 470, h: 170, x0: 0, x1: 60, y0: 0, y1: solved ? 60 : 2.4 };
    const P = b.plot(g);
    P.xticks([0, 10, 20, 30, 40, 50, 60]);
    P.yticks(solved ? [0, 10, 20, 30, 40, 50] : [0, 1, 2]);
    P.axes();
    b.text(g.x + g.w / 2, 248, 'time (ms)', { b: 1, sz: 13 });
    if (!solved) {
      b.text(g.x, 24, 'flux Φ through the coil (mWb)', { a: 'l', b: 1, sz: 13 });
      P.path([[0, 0], [50, 2], [60, 2]], { c: C.accent, w: 2.6 });
      P.path([[0, 0], [10, 2], [60, 2]], { c: C.analog, w: 2.6 });
      b.text(P.X(11.5), P.Y(1.25), 'fast push:', { a: 'l', sz: 12.5, b: 1, c: C.analog });
      b.text(P.X(11.5), P.Y(1.25) + 17, '2 mWb in 10 ms', { a: 'l', sz: 12.5, b: 1, c: C.analog });
      b.text(P.X(33), P.Y(0.82), 'slow push:', { a: 'l', sz: 12.5, b: 1, c: C.accent });
      b.text(P.X(33), P.Y(0.82) + 17, '2 mWb in 50 ms', { a: 'l', sz: 12.5, b: 1, c: C.accent });
      b.text(P.X(59), P.Y(2) - 9, 'ΔΦ = 2 mWb either way', { a: 'r', sz: 12.5, c: C.muted });
    } else {
      b.text(g.x, 24, 'induced voltage e (V)', { a: 'l', b: 1, sz: 13 });
      const pulse = (t, v, c) => {
        b.rect(P.X(0), P.Y(v), P.X(t) - P.X(0), P.Y(0) - P.Y(v), { fill: c, fop: 0.14, c: 'none', w: 0 });
        P.path([[0, 0], [0, v], [t, v], [t, 0], [60, 0]], { c, w: 2.6 });
      };
      pulse(50, 10, C.accent);
      pulse(10, 50, C.analog);
      b.text(P.X(11.5), P.Y(44), '250 × 2 mWb / 10 ms = 50 V', { a: 'l', sz: 12.5, b: 1, c: C.analog });
      b.text(P.X(11.5), P.Y(14), '250 × 2 mWb / 50 ms = 10 V', { a: 'l', sz: 12.5, b: 1, c: C.accent });
      b.text(P.X(59), P.Y(30), 'same area under both pulses:', { a: 'r', sz: 12.5, c: C.muted });
      b.text(P.X(59), P.Y(30) + 17, 'N · ΔΦ = 0.5 V·s', { a: 'r', sz: 12.5, c: C.muted });
    }
    return b.svg();
  }

  /** Lenz's law: the pole the coil makes to oppose an approaching and a leaving north pole. */
  function lenzSvg() {
    const b = fig(700, 280, 'Lenz’s law: when a north pole approaches a coil the induced current makes the near end of the coil a north pole, which repels the magnet; when the north pole is pulled away the current reverses and the near end becomes a south pole, which attracts the magnet; the meter needle swings opposite ways');
    const C = b.C;
    const draw = (px, title, coming, lines) => {
      b.panel(px, 10, 335, 260, title);
      const my = 113;
      b.magnet(px + 22, my - 17, 92, 34, { sz: 15 });
      if (coming) b.arrow(px + 34, 78, px + 102, 78, { c: C.accent, w: 2.6, head: 10 });
      else b.arrow(px + 102, 78, px + 34, 78, { c: C.accent, w: 2.6, head: 10 });
      b.text(px + 68, 66, coming ? 'pushed in' : 'pulled out', { sz: 12.5, b: 1, c: C.accent });
      // the coil, seen from the side: the arrows show the current in the front of each turn
      const x0 = px + 184, w = 116, y0 = my - 31, h = 62;
      b.rect(x0, y0, w, h, { fill: C.bg, c: C.muted, w: 1.2, r: 4 });
      b.turns(x0 + 8, y0, w - 16, h, { n: 5, w: 3.4, lean: 10, c: C.copper });
      for (let k = 0; k < 5; k++) {
        const tx = x0 + 8 + ((w - 16) * (k + 0.5)) / 5;
        b.tri(tx + (coming ? 1.2 : -1.2), my + (coming ? -6 : 6), coming ? Math.atan2(-(h + 8), 10) : Math.atan2(h + 8, -10), { c: C.analog, s: 13 });
      }
      b.text(x0 - 2, y0 - 10, coming ? 'N' : 'S', { sz: 15, b: 2, c: coming ? C.pos : C.neg });
      b.text(x0 + w + 2, y0 - 10, coming ? 'S' : 'N', { sz: 15, b: 2, c: coming ? C.neg : C.pos });
      b.text(x0 + w / 2, y0 - 12, 'induced poles', { sz: 12, c: C.muted });
      // the force on the magnet
      if (coming) b.arrow(x0 - 8, my, px + 122, my, { c: C.warn, w: 3, head: 10 });
      else b.arrow(px + 122, my, x0 - 8, my, { c: C.warn, w: 3, head: 10 });
      b.text((px + 114 + x0) / 2, my + 22, coming ? 'repels' : 'attracts', { sz: 12.5, b: 1, c: C.warn });
      // meter
      const mx = x0 + w / 2, mY = 192;
      b.wire([[x0 + 8, y0 + h + 4], [x0 + 8, mY], [mx - 18, mY]]);
      b.wire([[x0 + w - 8, y0 + h + 4], [x0 + w - 8, mY], [mx + 18, mY]]);
      b.circle(mx, mY, 18, { fill: C.bg, c: C.accent, w: 2 });
      b.line(mx, mY - 18, mx, mY - 13, { c: C.accent, w: 1.6 });
      const a = (coming ? 1 : -1) * 0.75;
      b.arrow(mx, mY + 9, mx + Math.sin(a) * 22, mY + 9 - Math.cos(a) * 22, { c: C.analog, w: 2.2, head: 7 });
      b.text(px + 96, mY - 2, 'induced current', { sz: 12.5, b: 1, c: C.analog });
      b.text(px + 96, mY + 15, coming ? 'one way' : 'the other way', { sz: 12.5, b: 1, c: C.analog });
      b.text(px + 167, 238, lines[0], { sz: 12.5, c: C.muted });
      b.text(px + 167, 256, lines[1], { sz: 12.5, c: C.muted });
    };
    draw(10, 'North pole approaching', true, ['the coil makes a north pole facing the magnet', 'and pushes back against its approach']);
    draw(355, 'North pole leaving', false, ['the current reverses: a south pole now faces', 'the magnet and tries to hold it back']);
    return b.svg();
  }

  /** One turn of a two-pole and of a four-pole machine: cycles per revolution. */
  function polesSvg() {
    const b = fig(700, 300, 'A two-pole rotor gives one cycle of voltage per revolution and must turn at 3600 revolutions per minute for 60 hertz; a four-pole rotor gives two cycles per revolution and needs only 1800 revolutions per minute');
    const C = b.C;
    const draw = (px, title, poles, lines) => {
      b.panel(px, 10, 335, 280, title);
      const cx = px + 86, cy = 124, r = 42;
      // stator ring with one coil side at the top, rotor inside
      b.circle(cx, cy, r + 17, { c: C.metal, w: 12, op: 0.55 });
      b.circle(cx, cy, r + 23, { c: C.ink, w: 1.4 });
      b.circle(cx, cy, r + 11, { c: C.ink, w: 1.4 });
      b.rect(cx - 9, cy - r - 23, 18, 12, { fill: C.copper, c: C.ink, w: 1.2, r: 2 });
      for (let k = 0; k < poles; k++) {
        const a0 = -Math.PI / 2 - Math.PI / poles + (k * 2 * Math.PI) / poles;
        const a1 = a0 + (2 * Math.PI) / poles;
        const am = (a0 + a1) / 2;
        const north = k % 2 === 0;
        b.path('M' + cx + ',' + cy + ' L' + (cx + r * Math.cos(a0)).toFixed(1) + ',' + (cy + r * Math.sin(a0)).toFixed(1) + ' A' + r + ',' + r + ' 0 0 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ',' + (cy + r * Math.sin(a1)).toFixed(1) + ' Z', { fill: north ? C.pos : C.neg, c: C.bg, w: 2 });
        b.text(cx + r * 0.58 * Math.cos(am), cy + r * 0.58 * Math.sin(am) + 5, north ? 'N' : 'S', { sz: 14, b: 2, c: C.page });
      }
      b.circle(cx, cy, 5, { fill: C.bg, c: C.ink, w: 1.6 });
      b.loop(cx, cy, r + 34, { c: C.accent, from: 150, sweep: 60, w: 2.2 });
      b.text(cx, cy - r - 30, 'stator coil', { sz: 12, c: C.copper, b: 1 });
      b.text(cx, cy + r + 46, 'rotor turns once', { sz: 12.5, c: C.accent, b: 1 });
      // voltage in the coil over that one revolution
      const g = { x: px + 196, y: 62, w: 118, h: 116, x0: 0, x1: 360, y0: -1.25, y1: 1.25 };
      const P = b.plot(g);
      P.xticks([0, 180, 360], (v) => v + '°', { grid: true });
      b.line(g.x, P.Y(0), g.x + g.w, P.Y(0), { c: C.ink, w: 1.6 });
      b.line(g.x, g.y, g.x, g.y + g.h, { c: C.ink, w: 1.6 });
      P.curve((x) => Math.sin(((x * Math.PI) / 180) * (poles / 2)), 0, 360, { n: 120, w: 2.6 });
      b.text(g.x + g.w / 2, 52, 'coil voltage', { sz: 12.5, b: 1 });
      b.text(g.x + g.w / 2, 212, 'rotor angle', { sz: 12.5, c: C.muted });
      b.text(px + 167, 250, lines[0], { sz: 13, b: 1 });
      b.text(px + 167, 270, lines[1], { sz: 12.5, c: C.muted });
    };
    draw(10, 'Two poles', 2, ['one revolution = 1 cycle', '60 Hz needs 60 turns a second: 3600 rpm']);
    draw(355, 'Four poles', 4, ['one revolution = 2 cycles', '60 Hz needs 30 turns a second: 1800 rpm']);
    return b.svg();
  }

  /** A conductor moving up across a field: the generator rule. */
  function cuttingSvg() {
    let s = S.open(560, 250, 'A conductor moving across a magnetic field has a voltage induced in it; Fleming’s right-hand rule gives the direction');
    s += S.rect(30, 40, 46, 170, { fill: 'pos', col: 'pos', rx: 4 });
    s += S.rect(284, 40, 46, 170, { fill: 'neg', col: 'neg', rx: 4 });
    s += S.t(53, 132, 'N', { col: 'var(--c-bg)', size: 18, weight: 700 });
    s += S.t(307, 132, 'S', { col: 'var(--c-bg)', size: 18, weight: 700 });
    [70, 105, 145, 180].forEach((y) => {
      s += S.line(80, y, 280, y, { col: 'field', w: 1.6, dash: '6 4' });
      s += S.head(230, y, 0, 'field', 9);
    });
    s += S.t(130, 30, 'field B', { col: 'field', size: 13 });
    // the conductor, end-on, moving up
    s += S.cross(180, 145, 14, 'analog');
    s += S.arrow(180, 126, 180, 72, { col: 'accent', w: 3, head: 11 });
    s += S.t(194, 92, 'motion v', { col: 'accent', size: 13, anchor: 'start' });
    s += S.t(180, 201, 'induced current', { col: 'analog', size: 12.5 });
    s += S.t(180, 217, 'into the page ⊗', { col: 'analog', size: 12.5 });
    s += S.t(180, 242, 'conductor of length l (into the page)', { col: 'muted', size: 12, weight: 500 });
    // the rule
    s += S.t(450, 64, 'Right hand:', { col: 'ink', size: 14, weight: 700 });
    s += S.t(450, 92, 'thumb → motion', { col: 'accent', size: 13.5 });
    s += S.t(450, 116, 'first finger → field', { col: 'field', size: 13.5 });
    s += S.t(450, 140, 'second finger → current', { col: 'analog', size: 13.5 });
    s += S.t(450, 176, 'e = B · l · v', { col: 'ink', size: 17, weight: 700 });
    s += S.t(450, 198, '(motion at right angles', { col: 'muted', size: 12, weight: 500 });
    s += S.t(450, 214, 'to the field)', { col: 'muted', size: 12, weight: 500 });
    return s + S.close();
  }

  /** Eddy currents in a solid and a laminated core. */
  function eddySvg() {
    let s = S.open(560, 250, 'Eddy currents circulate in a solid core; splitting the core into thin insulated laminations confines them and cuts the loss');
    // solid block
    s += S.rect(40, 30, 180, 170, { fill: 'metal', col: 'line', rx: 3, op: 0.55 });
    [[150, 136], [104, 92], [58, 48]].forEach(([w, h], k) => {
      s += S.rect(130 - w / 2, 115 - h / 2, w, h, { fill: 'none', col: 'bad', w: 2.2 - k * 0.4, rx: 22 });
      s += S.head(130, 115 - h / 2, 0, 'bad', 9);
      s += S.head(130, 115 + h / 2, Math.PI, 'bad', 9);
    });
    s += S.t(130, 222, 'solid iron:', { col: 'ink', size: 13.5 });
    s += S.t(130, 240, 'large eddy currents, hot core', { col: 'bad', size: 12.5, weight: 500 });
    // laminated block
    const x0 = 330;
    const n = 7;
    const w = 180 / n;
    for (let k = 0; k < n; k++) {
      const x = x0 + k * w;
      s += S.rect(x + 1.5, 30, w - 3, 170, { fill: 'metal', col: 'line', op: 0.55 });
      s += S.rect(x + 6, 52, w - 12, 126, { fill: 'none', col: 'bad', w: 1.4, rx: 7 });
      s += S.head(x + w / 2, 52, 0, 'bad', 6);
    }
    for (let k = 1; k < n; k++) s += S.line(x0 + k * w, 30, x0 + k * w, 200, { col: 'warn', w: 1.5 });
    s += S.t(420, 222, 'thin insulated laminations:', { col: 'ink', size: 13.5 });
    s += S.t(420, 240, 'small eddy currents, little heat', { col: 'good', size: 12.5, weight: 500 });
    s += S.t(275, 112, 'alternating', { col: 'field', size: 12.5 });
    s += S.t(275, 128, 'flux through', { col: 'field', size: 12.5 });
    s += S.t(275, 144, 'the page', { col: 'field', size: 12.5 });
    return s + S.close();
  }

  EL.lesson({
    id: 'electromagnetic-induction',
    subcategory: 'magnetism',
    title: 'Electromagnetic induction',
    summary: 'A changing magnetic field makes a voltage: relative motion, Faraday’s law and Lenz’s law, the voltage in a moving conductor, how a generator makes a sine wave, and eddy currents and laminated cores.',
    level: 'intermediate',
    minutes: 40,
    objectives: [
      'State Faraday’s law and calculate the induced voltage from the rate of change of flux linkage',
      'Use Lenz’s law to find the direction of an induced voltage or current',
      'Calculate the voltage induced in a conductor moving through a field, $e = B l v$',
      'Explain how a rotating coil generates a sine wave, and relate its frequency to speed and pole count',
      'Explain eddy currents and why transformer and motor cores are laminated',
    ],
    references: [
      { book: 'grob', where: 'Chapter 14, sections 14-8 and 14-9 (induced current; generating an induced voltage); Chapter 15, section 15-2 (the alternating-voltage generator); Chapter 19, section 19-9 (core losses)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (sections 7-5, Electromagnetic Induction, and 7-6, DC Generators)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.20.1 Generating AC, 2.24.2 Magnetic Fields and Their Influence, 2.24.14 Mutual Inductance and Magnetic Coupling)' },
    ],
    tags: ['induction', 'faraday', 'lenz', 'generator', 'alternator', 'eddy current', 'lamination', 'emf'],
    blocks: [
      {
        type: 'text',
        md:
          'The previous lesson showed that a current makes a magnetic field. In 1831 Michael Faraday found the reverse: a magnetic field can make a current — but only while it is **changing**. Push a magnet into a coil connected to a meter and the needle kicks. Hold the magnet still inside the coil and the needle sits at zero, however strong the magnet. Pull it out and the needle kicks the other way.\n\n' +
          'This is [[electromagnetic induction]]. What matters is **relative motion**, or more exactly a change in the flux passing through the coil. You can move the magnet, move the coil, or keep both still and change the current in a nearby electromagnet (which is how a [transformer](#lesson-transformers) works) — the result is the same, an [[induced voltage]].',
      },
      {
        type: 'sim',
        id: 'faraday-induction',
        caption: 'Push the magnet in, pull it out, or drag it yourself. Compare the peak voltage at different speeds and with different numbers of turns, and watch which way the needle swings.',
      },
      {
        type: 'steps',
        title: 'What the meter shows',
        items: [
          { title: 'Magnet approaching', md: 'The flux through the coil is growing: a voltage is induced and the needle swings one way.' },
          { title: 'Magnet still', md: 'The flux is large but **not changing**: no voltage, needle at zero.' },
          { title: 'Magnet leaving', md: 'The flux is shrinking: the needle swings the **other** way.' },
          { title: 'Faster, or more turns', md: 'Move faster and the same change of flux happens in less time — a bigger voltage. Use more turns and every turn adds its own share — a bigger voltage again.' },
        ],
      },
      { type: 'text', md: '## Faraday’s law' },
      {
        type: 'text',
        md:
          'Faraday’s experiments come down to one rule, [[Faraday’s law]]: the voltage induced in a coil equals the number of turns times the **rate of change** of the flux through it. The product $N\\Phi$ is called the **flux linkage** — the flux counted once for every turn it passes through.',
      },
      {
        type: 'formula',
        tex: 'e = N\\,\\frac{\\Delta \\Phi}{\\Delta t}',
        caption: 'Faraday’s law: induced voltage from the rate of change of flux',
        where: [
          ['e', 'induced voltage (V)'],
          ['N', 'number of turns linked by the changing flux'],
          ['\\Delta \\Phi', 'change of flux through the coil (Wb)'],
          ['\\Delta t', 'time taken for the change (s)'],
        ],
      },
      {
        type: 'example',
        title: 'A magnet into a coil',
        problem: 'Pushing a magnet into a 250-turn coil raises the flux through it from 0 to 2 mWb in 50 ms. What average voltage is induced? What if the same push takes only 10 ms?',
        figure: { svg: faradaySvg(false), caption: 'The flux through the coil for the two pushes. Both end at the same 2 mWb; only the time taken differs.' },
        solved: { svg: faradaySvg(true), caption: 'The voltage is the slope of the flux graph times the number of turns. The quick push gives five times the voltage for a fifth of the time.' },
        steps: [
          '$\\Delta\\Phi / \\Delta t = 2 \\times 10^{-3} / 0.05 = 0.04$ Wb/s.',
          '$e = N\\,\\Delta\\Phi/\\Delta t = 250 \\times 0.04 = 10$ V.',
          'Five times faster (10 ms) gives five times the rate of change: 50 V. The same flux change, more quickly, induces more voltage.',
        ],
        answer: '10 V, then 50 V',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'The flux through a 400-turn coil falls steadily from 1.5 mWb to 0.3 mWb in 20 ms. What voltage is induced?',
          answer: 24,
          unit: 'V',
          calc: [{ expr: '1.5e-3-0.3e-3', label: 'Change in flux $\\Delta\\Phi$ (Wb)', unit: 'Wb' }, { expr: '400*Ans/20e-3', label: '$e = N\\,\\Delta\\Phi/\\Delta t$' }],
          explain: '$\\Delta\\Phi = 1.2$ mWb, so $e = 400 \\times 1.2 \\times 10^{-3} / 0.02 = 24$ V.',
        },
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Webers and volt-seconds',
        md: 'Faraday’s law tells you what a weber is: a flux that changes by 1 Wb in 1 s induces 1 V in a single turn. So 1 Wb = 1 V·s.',
      },
      { type: 'text', md: '## Lenz’s law: which way?' },
      {
        type: 'text',
        md:
          'The direction of the induced voltage is fixed by [[Lenz’s law]]: **the induced current always flows so as to oppose the change that produced it.**\n\n' +
          'Push a north pole toward a coil and the induced current turns the coil into an electromagnet with a **north** pole facing the magnet, pushing back against it. Pull the magnet away and the current reverses, making the near end a **south** pole that tries to hold the magnet back. Either way you have to do work to move the magnet — and that work is where the electrical energy comes from. (That is why some formulas write $e = -N\\,\\Delta\\Phi/\\Delta t$: the minus sign is Lenz’s law.)',
      },
      { type: 'figure', svg: lenzSvg(), caption: 'Lenz’s law for a north pole. Coming or going, the pole that the induced current gives the near end of the coil works against the motion, and the current (the arrows on the turns, and the meter) reverses between the two.' },
      {
        type: 'callout',
        kind: 'key',
        title: 'Lenz’s law is conservation of energy',
        md: 'Imagine the induced current *helped* the change instead: an approaching magnet would be pulled in faster, inducing more current, pulling harder still — energy from nowhere. Nature does not allow it. The induced current always opposes, so the energy in the circuit is paid for by whoever moves the magnet. A coil does the same to changes of its *own* current: that opposing voltage is the [[back-emf]] of an inductor, the subject of [Inductors and inductance](#lesson-inductors).',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'The **south** pole of a magnet is pulled away from the end of a coil. What pole does the induced current make at that end of the coil?',
          choices: ['North — attracting the departing south pole, opposing its removal', 'South — repelling it, helping it on its way', 'No pole, because the magnet is moving away', 'It depends on the number of turns'],
          answer: 0,
          explain: 'The change is “south pole leaving”. To oppose it the coil must try to hold on to the magnet, so it makes an unlike pole — north — facing it.',
        },
      },
      { type: 'text', md: '## A conductor moving across a field' },
      {
        type: 'text',
        md:
          'You do not need a coil at all. A single straight conductor moving sideways through a field sweeps across field lines, and a voltage appears between its ends. The faster it moves, the stronger the field and the longer the conductor, the more voltage. Only motion **across** the field counts: sliding the conductor along the field lines induces nothing.',
      },
      { type: 'figure', svg: cuttingSvg(), caption: 'A conductor cutting across a field. Fleming’s right-hand rule (for conventional current) gives the direction of the induced current.' },
      {
        type: 'formula',
        tex: 'e = B \\cdot l \\cdot v \\,(\\sin\\theta)',
        caption: 'Voltage induced in a straight conductor moving through a uniform field',
        where: [
          ['e', 'induced voltage (V)'],
          ['B', 'flux density (T)'],
          ['l', 'length of conductor inside the field (m)'],
          ['v', 'speed of the conductor (m/s)'],
          ['\\theta', 'angle between the motion and the field: 90° (sin = 1) when moving straight across it, 0° when moving along it'],
        ],
      },
      {
        type: 'example',
        title: 'One conductor in a generator',
        problem: 'A 0.25 m long conductor on a generator rotor moves at 12 m/s straight across a field of 0.8 T. What voltage is induced in it?',
        steps: [
          'Motion is at right angles to the field, so $\\sin\\theta = 1$.',
          '$e = B l v = 0.8 \\times 0.25 \\times 12 = 2.4$ V.',
          'A real generator connects many such conductors in series to get a useful voltage.',
        ],
        answer: '2.4 V',
      },
      { type: 'text', md: '## The generator: turning motion into a sine wave' },
      {
        type: 'text',
        md:
          'Spin a coil between two magnet poles. Twice per turn the coil faces the poles squarely and holds the most flux — but at that moment its sides are moving *along* the field lines, so the flux is momentarily not changing and the voltage is zero. A quarter-turn later the coil is edge-on: no flux at all passes through it, yet its sides are cutting straight across the field and the flux is changing fastest. That is where the voltage peaks. Steady rotation makes the voltage follow a **sine wave**, reversing every half-turn: alternating current. ([Alternating current and the sine wave](#lesson-sine-wave) takes the waveform itself further: peak, rms, period and frequency.)',
      },
      {
        type: 'sim',
        id: 'ac-generator',
        caption: 'Watch the flux (dashed) and the voltage against angle. The voltage is greatest where the flux passes through zero. Change the speed, turns and field; then swap the slip rings for a commutator.',
      },
      {
        type: 'formula',
        tex: 'V_p = N B A \\omega \\qquad \\omega = 2\\pi \\frac{n}{60}',
        caption: 'Peak voltage of a coil turning in a uniform field',
        where: [
          ['V_p', 'peak induced voltage (V)'],
          ['N', 'turns on the coil'],
          ['B', 'flux density (T)'],
          ['A', 'area of the coil (m²)'],
          ['\\omega', 'angular speed (rad/s); n is the speed in revolutions per minute'],
        ],
      },
      {
        type: 'example',
        title: 'Peak voltage of a turning coil',
        problem: 'The coil in the simulation above has 100 turns, measures 10 cm × 10 cm and turns at 3600 rpm in a field of 0.2 T. What are its peak voltage, its rms voltage and its frequency?',
        steps: [
          'Angular speed: $\\omega = 2\\pi \\times 3600/60 = 377$ rad/s.',
          'Area: $A = 0.1 \\times 0.1 = 0.01$ m².',
          '$V_p = N B A \\omega = 100 \\times 0.2 \\times 0.01 \\times 377 = 75.4$ V.',
          'The rms value — the figure an AC voltmeter reads — is $V_p/\\sqrt{2} = 53.3$ V for a sine wave. One turn of this two-pole machine is one cycle, and 3600 rpm is 60 turns a second: $f = 60$ Hz, the frequency of the power line.',
        ],
        answer: 'Peak 75.4 V, 53.3 V rms, 60 Hz — the readouts of the simulation at its starting settings',
      },
      {
        type: 'keys',
        calc: '100*0.2*0.01*2*pi*3600/60',
        unit: 'V',
        title: 'On the calculator: $V_p = N B A \\omega$ in one line',
        caption: 'Keying $2\\pi n/60$ straight into the product avoids rounding ω on the way.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistake: rpm is not ω',
        md: 'The formula needs the angular speed in **radians per second**. 3600 rpm is 60 turns a second, and each turn is $2\\pi$ radians, so $\\omega = 377$ rad/s. Put 3600 into the formula instead and the answer comes out nearly ten times too large.',
      },
      {
        type: 'text',
        md:
          'One turn of a two-pole machine gives one cycle. A machine with more poles gives one cycle for each **pair** of poles it passes, so it needs to turn more slowly for the same frequency:',
      },
      { type: 'figure', svg: polesSvg(), caption: 'Each north–south pair that sweeps past the coil gives one cycle. Four poles give two cycles per revolution, so the machine can turn at half the speed for the same frequency.' },
      {
        type: 'formula',
        tex: 'f = \\frac{p \\cdot n}{120}',
        caption: 'Output frequency of an alternator',
        where: [
          ['f', 'frequency (Hz)'],
          ['p', 'number of poles (always even: 2, 4, 6 …)'],
          ['n', 'speed in revolutions per minute (rpm)'],
        ],
      },
      {
        type: 'table',
        head: ['Poles', 'Speed for 60 Hz', 'Speed for 50 Hz', 'Typical machine'],
        rows: [
          ['2', '3600 rpm', '3000 rpm', 'Steam and gas turbines'],
          ['4', '1800 rpm', '1500 rpm', 'Diesel generator sets'],
          ['24', '300 rpm', '250 rpm', 'Slow water turbines'],
        ],
        caption: 'Pole count and speed for line frequency: 60 Hz in North America, 50 Hz in most other countries',
      },
      {
        type: 'example',
        title: 'Alternator frequency',
        problem: 'A 6-pole alternator turns at 1000 rpm. What frequency does it generate? How fast would it need to turn for 60 Hz?',
        steps: [
          '$f = p\\,n/120 = 6 \\times 1000 / 120 = 50$ Hz.',
          'For 60 Hz: $n = 120 f / p = 120 \\times 60 / 6 = 1200$ rpm.',
        ],
        answer: '50 Hz; 1200 rpm',
      },
      { type: 'text', md: '## Eddy currents and laminations' },
      {
        type: 'text',
        md:
          'Induction does not only happen in wires. Any piece of metal in a changing magnetic field has voltages induced in it, and because the metal is a conductor those voltages drive currents that swirl around inside it — [[eddy current|eddy currents]]. In a solid iron transformer core they would waste a lot of power as heat (and, by Lenz’s law, they also oppose the very flux the core is meant to carry).\n\n' +
          'The cure is to build the core from thin sheets of iron, a few tenths of a millimeter thick, each coated with insulation: a [[lamination|laminated]] core. The flux still runs along the sheets, but the eddy currents can only circulate within each thin sheet, where the induced voltage around each small loop is tiny. Eddy-current loss rises with the square of the frequency and the square of the lamination thickness, so high-frequency cores use ferrite or powdered iron instead — materials that barely conduct at all.',
      },
      { type: 'figure', svg: eddySvg(), caption: 'Same flux, same metal — but thin insulated sheets stop the eddy currents from flowing in large loops.' },
      {
        type: 'compare',
        items: [
          {
            title: 'Eddy currents as a nuisance',
            md: 'Heat in transformer, motor and inductor cores; heating of nearby metal brackets and screens; drag on moving metal parts.',
          },
          {
            title: 'Eddy currents put to work',
            md: '**Induction cooktops** and furnaces heat metal directly. **Eddy-current brakes** on trains and roller coasters slow a metal rail or disc with no contact. **Metal detectors** sense the field from the eddy currents they induce. Old electric meters used them to turn their aluminum disc.',
          },
        ],
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Anything that turns can be a generator',
        md: 'A motor shaft turned by hand, by the wind or by a coasting load generates a voltage at its terminals, even with the supply switched off. Lock out and short (or isolate) motors and generators before working on them, and remember that long cables running beside power lines can pick up induced voltages too.',
      },
      {
        type: 'keypoints',
        items: [
          'A voltage is induced in a circuit whenever the flux linking it changes — by moving a magnet, moving the coil or changing a nearby current. No change, no voltage.',
          'Faraday’s law: $e = N\\,\\Delta\\Phi/\\Delta t$. Faster changes and more turns give more voltage.',
          'Lenz’s law: the induced current opposes the change that causes it — this is energy conservation.',
          'A conductor moving across a field: $e = B l v$ (times sin θ if the motion is not at right angles).',
          'A coil turning steadily in a field generates a sine wave, $V_p = N B A \\omega$; the voltage peaks when the flux through the coil is zero.',
          'Alternator frequency $f = p\\,n/120$.',
          'Eddy currents circulate in solid metal in a changing field; laminated cores, ferrites and powdered iron keep them small.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A magnet rests motionless inside a coil connected to a sensitive meter. What does the meter show?',
        choices: ['Zero, because the flux through the coil is not changing', 'A steady reading proportional to the magnet’s strength', 'A reading that slowly rises', 'A sine wave'],
        answer: 0,
        explain: 'Induction needs a change of flux. A large but steady flux induces nothing.',
      },
      {
        type: 'numeric',
        q: 'The flux through a 150-turn coil changes by 4 mWb in 0.1 s. What average voltage is induced?',
        answer: 6,
        unit: 'V',
        calc: '150*4e-3/0.1',
        explain: '$e = N\\,\\Delta\\Phi/\\Delta t = 150 \\times 0.004 / 0.1 = 6$ V.',
      },
      {
        type: 'tf',
        q: 'Doubling the number of turns on a coil doubles the voltage induced by the same changing flux.',
        answer: true,
        explain: 'Each turn has the same voltage induced in it and the turns are in series, so $e$ is proportional to $N$.',
      },
      {
        type: 'mcq',
        q: 'Lenz’s law says that the induced current…',
        choices: ['opposes the change of flux that produced it', 'always flows clockwise', 'helps the change of flux that produced it', 'is in phase with the flux'],
        answer: 0,
        explain: 'Opposition is required by conservation of energy: the work done against the opposing force is what supplies the electrical energy.',
      },
      {
        type: 'numeric',
        q: 'A 0.4 m conductor moves at 5 m/s at right angles to a field of 0.6 T. What voltage is induced across its ends?',
        answer: 1.2,
        unit: 'V',
        calc: '0.6*0.4*5',
        explain: '$e = B l v = 0.6 \\times 0.4 \\times 5 = 1.2$ V.',
      },
      {
        type: 'numeric',
        q: 'An alternator with 8 poles must produce 60 Hz. At what speed must it turn?',
        answer: 900,
        unit: 'rpm',
        calc: '120*60/8',
        explain: '$n = 120 f / p = 120 \\times 60 / 8 = 900$ rpm.',
      },
      {
        type: 'mcq',
        q: 'At what point in its rotation does a simple generator coil produce its maximum voltage?',
        choices: [
          'When its plane is parallel to the field, so no flux passes through it but the flux is changing fastest',
          'When it faces the poles squarely and holds the most flux',
          'At the same instant as the flux through it is greatest',
          'The voltage is the same at every angle',
        ],
        answer: 0,
        explain: 'The voltage depends on the *rate of change* of flux. When the coil is edge-on to the field its sides cut straight across the lines, so the flux changes fastest — even though it is passing through zero.',
      },
      {
        type: 'multi',
        q: 'Which of these reduce eddy-current loss in a transformer core? Select all that apply.',
        choices: ['Making the core from thin insulated laminations', 'Using ferrite at high frequencies', 'Using a solid block of iron', 'Using thicker laminations'],
        answer: [0, 1],
        explain: 'Eddy-current loss grows with the square of the lamination thickness and of the frequency. Thin insulated laminations, or a poorly conducting material such as ferrite, keep the loops small.',
      },
      {
        type: 'match',
        q: 'Match each machine or device with the effect it relies on.',
        pairs: [
          ['Induction cooktop', 'Eddy currents heat the pan'],
          ['Alternator', 'A coil turning in a field gives a sine wave'],
          ['Dynamic microphone', 'A coil moved by sound in a magnet’s field'],
          ['Laminated core', 'Keeps eddy currents small'],
        ],
        explain: 'All four come from electromagnetic induction: a changing flux induces a voltage in whatever conductor it links.',
      },
      { type: 'gen', exercise: 'faraday-induced-voltage' },
      { type: 'gen', exercise: 'generator-frequency' },
    ],
  });
})();
