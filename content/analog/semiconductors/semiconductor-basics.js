/* Lesson: Semiconductor basics (Analog → Semiconductor devices). */
(function () {
  'use strict';
  const K = EL.semiKit;

  // --- figures (inline SVG, colors from the theme) ---------------------------------------------
  // a carrier drawn the way the animations draw it: filled dot with a minus, open ring with a plus
  function electron(b, x, y, r) {
    b.circle(x, y, r, { fill: b.C.electron, c: 'none', w: 0 });
    b.line(x - r * 0.45, y, x + r * 0.45, y, { c: b.C.bg, w: Math.max(1.4, r * 0.28), cap: 'butt' });
  }
  function hole(b, x, y, r) {
    b.circle(x, y, r, { fill: b.C.bg, c: b.C.hole, w: 2 });
    b.line(x - r * 0.45, y, x + r * 0.45, y, { c: b.C.hole, w: 1.6, cap: 'butt' });
    b.line(x, y - r * 0.45, x, y + r * 0.45, { c: b.C.hole, w: 1.6, cap: 'butt' });
  }

  // Resistivity on a logarithmic scale: copper, silicon (doped and pure) and glass.
  function resistivitySvg() {
    const b = K.fig(700, 236, 'Resistivity on a logarithmic scale from 10 to the power minus 8 to 10 to the power 14 ohm meters: copper at the low end, glass at the high end, and silicon anywhere from 10 to the minus 5 to about 2000 depending on doping');
    const C = b.C;
    const X = (l) => 40 + ((l + 8) / 22) * 620; // l = log10 of the resistivity in Ω·m
    const ay = 178;
    // the span silicon covers
    b.rect(X(-5) - 8, 52, X(Math.log10(2000)) - X(-5) + 16, 90, { fill: C.panel, c: 'none', w: 0, r: 8 });
    for (let l = -8; l <= 14; l += 2) {
      b.line(X(l), 26, X(l), ay, { c: C.grid, w: 1 });
      b.line(X(l), ay, X(l), ay + 5, { c: C.muted, w: 1.5 });
      b.text(X(l), ay + 22, '10^{' + String(l).replace('-', '−') + '}', { sz: 12, c: C.muted, b: 0 });
    }
    b.line(40, ay, 660, ay, { c: C.muted, w: 1.5 });
    b.text(350, ay + 48, 'resistivity in Ω·m, logarithmic scale: each division is 100 times the one before', { sz: 12.5, c: C.muted, b: 0 });
    const bar = (l1, l2, y, col) => b.rect(X(l1), y - 7, X(l2) - X(l1), 14, { fill: col, c: 'none', w: 0, r: 4 });
    const pt = (l, y, col) => b.circle(X(l), y, 7, { fill: col, c: 'none', w: 0 });
    pt(Math.log10(1.7e-8), 38, C.copper);
    b.text(X(-7.77) + 14, 42.5, 'copper', { a: 'l' });
    b.text(X(-7.77) + 66, 42.5, 'conductor', { a: 'l', c: C.muted, b: 0, sz: 12 });
    bar(-5, -3, 68, C.analog);
    b.text(X(-3) + 10, 72.5, 'heavily doped silicon', { a: 'l' });
    bar(-2, 0, 96, C.analog);
    b.text(X(0) + 10, 100.5, 'lightly doped silicon', { a: 'l' });
    pt(Math.log10(2000), 124, C.analog);
    b.text(X(3.3) + 14, 128.5, 'pure silicon', { a: 'l' });
    b.text(X(3.3) + 110, 87, 'one material:', { a: 'l', c: C.muted, b: 0, sz: 12 });
    b.text(X(3.3) + 110, 103, 'doping sets it', { a: 'l', c: C.muted, b: 0, sz: 12 });
    bar(10, 14, 156, C.muted);
    b.text(X(10) - 10, 160.5, 'glass', { a: 'r' });
    b.text(X(10) - 50, 160.5, 'insulator', { a: 'r', c: C.muted, b: 0, sz: 12 });
    return b.svg();
  }

  // A hole moving through the bonds: three snapshots of one row of bond electrons.
  function holeHopSvg() {
    const b = K.fig(660, 262, 'Three snapshots of a row of bond electrons with one hole. In each snapshot the electron next to the hole hops one place toward the positive side, so the hole moves one place toward the negative side');
    const C = b.C;
    const sx = (i) => 150 + i * 45;
    const rows = [56, 120, 184];
    // the two terminals
    b.rect(96, 30, 8, 180, { fill: C.pos, c: 'none', w: 0, r: 3 });
    b.text(100, 22, '+', { sz: 17, c: C.pos, b: 2 });
    b.rect(556, 30, 8, 180, { fill: C.neg, c: 'none', w: 0, r: 3 });
    b.text(560, 22, '−', { sz: 17, c: C.neg, b: 2 });
    rows.forEach((y, k) => {
      const hi = 3 + k; // where the hole is in this snapshot
      b.text(48, y + 5, ['first', 'then', 'then'][k], { sz: 12.5, c: C.muted, b: 0 });
      b.line(sx(0) - 20, y, sx(8) + 20, y, { c: C.line, w: 5 });
      for (let i = 0; i <= 8; i++) {
        if (i === hi) hole(b, sx(i), y, 10);
        else electron(b, sx(i), y, 8);
      }
      // the neighbor on the − side hops into the hole
      const x1 = sx(hi + 1), x2 = sx(hi);
      b.path('M' + (x1 - 3) + ',' + (y - 13) + 'Q' + (x1 + x2) / 2 + ',' + (y - 34) + ' ' + (x2 + 6) + ',' + (y - 15), { c: C.electron, w: 1.8 });
      b.poly([[x2 + 1, y - 12], [x2 + 11, y - 13], [x2 + 5.5, y - 21]], { fill: C.electron, c: 'none', w: 0 });
    });
    b.arrow(sx(1) + 34, 232, sx(1) - 12, 232, { c: C.electron, w: 2.2 });
    b.text(sx(1) + 44, 236.5, 'each electron hops one place', { a: 'l', c: C.electron, sz: 12.5 });
    b.arrow(sx(3), 250, sx(5), 250, { c: C.hole, w: 2.2 });
    b.text(sx(5) + 10, 254.5, 'the hole travels the other way', { a: 'l', c: C.hole, sz: 12.5 });
    return b.svg();
  }

  // Electron and hole densities on a logarithmic scale: pure silicon and the two dopings.
  function carrierScaleSvg() {
    const b = K.fig(700, 268, 'Electron and hole densities on a logarithmic scale. Pure silicon: both at 10 to the 10 per cubic centimeter. N-type with 2 times 10 to the 15 donors: electrons 2 times 10 to the 15, holes 5 times 10 to the 4. P-type with the same number of acceptors: the two are exchanged');
    const C = b.C;
    const X = (l) => 196 + ((l - 4) / 12) * 474;
    const ay = 218;
    for (let l = 4; l <= 16; l += 2) {
      b.line(X(l), 40, X(l), ay, { c: C.grid, w: 1 });
      b.line(X(l), ay, X(l), ay + 5, { c: C.muted, w: 1.5 });
      b.text(X(l), ay + 22, '10^{' + l + '}', { sz: 12, c: C.muted, b: 0 });
    }
    b.line(X(4), ay, X(16), ay, { c: C.muted, w: 1.5 });
    b.text(X(10), ay + 46, 'carriers per cm³, logarithmic scale', { sz: 12.5, c: C.muted, b: 0 });
    b.line(X(10), 34, X(10), ay, { c: C.muted, w: 1.5, dash: '5 4' });
    b.text(X(10), 26, 'n_{i} = 10^{10}', { sz: 12.5 });
    // legend
    electron(b, 28, 22, 7);
    b.text(41, 26.5, 'free electrons, n', { a: 'l', sz: 12.5, c: C.electron });
    hole(b, 28, 44, 7);
    b.text(41, 48.5, 'holes, p', { a: 'l', sz: 12.5, c: C.hole });
    const lHi = Math.log10(2e15), lLo = Math.log10(5e4);
    const row = (y, name, sub, ln, lp) => {
      b.text(20, y - 3, name, { a: 'l' });
      b.text(20, y + 14, sub, { a: 'l', sz: 12, c: C.muted, b: 0 });
      if (ln !== lp) {
        const hiIsN = ln > lp;
        b.arrow(X(10) + 6, y, X(lHi) - 12, y, { c: C.muted, w: 1.6, head: 7 });
        b.arrow(X(10) - 6, y, X(lLo) + 12, y, { c: C.muted, w: 1.6, head: 7 });
        b.text((X(10) + X(lHi)) / 2, y - 9, '× 200,000', { sz: 12, c: C.muted, b: 0 });
        b.text((X(10) + X(lLo)) / 2, y - 9, '÷ 200,000', { sz: 12, c: C.muted, b: 0 });
        b.text(X(lHi) + 12, y + 26, (hiIsN ? 'n' : 'p') + ' = 2 × 10^{15}', { a: 'r', sz: 12.5, c: hiIsN ? C.electron : C.hole });
        b.text(X(lLo) - 12, y + 26, (hiIsN ? 'p' : 'n') + ' = 5 × 10^{4}', { a: 'l', sz: 12.5, c: hiIsN ? C.hole : C.electron });
        electron(b, X(ln), y, 7.5);
        hole(b, X(lp), y, 7.5);
      } else {
        hole(b, X(lp), y, 11);
        electron(b, X(ln), y, 6);
      }
    };
    row(86, 'Pure silicon', 'n = p = n_{i}', 10, 10);
    row(132, 'N-type', 'N_{D} = 2 × 10^{15} donors', lHi, lLo);
    row(180, 'P-type', 'N_{A} = 2 × 10^{15} acceptors', lLo, lHi);
    return b.svg();
  }

  // Drift (a field pushes) beside diffusion (crowding pushes).
  function driftDiffusionSvg() {
    const b = K.fig(700, 232, 'Left: drift. A bar with a positive plate on the left and a negative plate on the right; electrons move toward the positive plate, holes toward the negative plate, and both give current in the same direction. Right: diffusion. Electrons crowded at the left end of a bar spread toward the sparse right end with no field applied');
    const C = b.C;
    const bar = (ox) => b.rect(ox + 30, 48, 256, 112, { fill: C.panel, c: C.line, w: 1.5, r: 6 });
    // drift
    b.text(178, 24, 'Drift: a field pushes the carriers', { sz: 14 });
    bar(20);
    b.rect(38, 48, 8, 112, { fill: C.pos, c: 'none', w: 0, r: 3 });
    b.text(30, 109, '+', { sz: 17, c: C.pos, b: 2 });
    b.rect(310, 48, 8, 112, { fill: C.neg, c: 'none', w: 0, r: 3 });
    b.text(327, 109, '−', { sz: 17, c: C.neg, b: 2 });
    b.arrow(120, 66, 240, 66, { c: C.field, w: 2 });
    b.text(112, 70.5, 'field', { a: 'r', c: C.field, sz: 12.5 });
    [[110, 96], [200, 90], [262, 124]].forEach((p) => {
      b.arrow(p[0] - 11, p[1], p[0] - 40, p[1], { c: C.electron, w: 2, head: 7 });
      electron(b, p[0], p[1], 8);
    });
    [[92, 136], [165, 122], [222, 142]].forEach((p) => {
      b.arrow(p[0] + 11, p[1], p[0] + 40, p[1], { c: C.hole, w: 2, head: 7 });
      hole(b, p[0], p[1], 8);
    });
    b.arrow(84, 182, 276, 182, { c: C.analog, w: 2.4, head: 10 });
    b.text(180, 206, 'current: both carriers add to it', { c: C.analog, sz: 12.5 });
    // diffusion
    b.text(522, 24, 'Diffusion: crowding pushes them', { sz: 14 });
    bar(364);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    // columns of carriers, crowded at the left end and thinning out to the right
    const pts = [];
    [7, 6, 5, 4, 4, 3, 3, 2, 2, 1, 1].forEach((n, k) => {
      for (let j = 0; j < n; j++) pts.push([410 + k * 22.5 + (rnd() - 0.5) * 8, 56 + ((j + 0.5 + (rnd() - 0.5) * 0.3) * 96) / n]);
    });
    pts.forEach((p) => electron(b, p[0], p[1], 4.8));
    b.arrow(430, 182, 620, 182, { c: C.electron, w: 2.4, head: 10 });
    b.text(525, 206, 'net flow from crowded to sparse, with no field', { c: C.electron, sz: 12.5 });
    return b.svg();
  }

EL.lesson({
  id: 'semiconductor-basics',
  subcategory: 'semiconductors',
  title: 'Semiconductors: silicon, holes and doping',
  summary: 'Why silicon is neither a conductor nor an insulator — and how a pinch of impurity turns it into N-type or P-type material.',
  level: 'beginner',
  minutes: 35,
  objectives: [
    'Explain the difference between conductors, insulators and semiconductors in terms of how tightly atoms hold their outer electrons',
    'Describe the covalent-bond crystal of silicon and how heat creates electron–hole pairs',
    'Explain what a hole is and why it behaves like a positive charge',
    'Distinguish intrinsic from extrinsic material and describe N-type and P-type doping',
    'Identify majority and minority carriers and estimate their numbers with $n \\cdot p = n_i^2$',
    'Tell drift current from diffusion current',
  ],
  references: [
    { book: 'grob', where: 'Chapter 27, section 27-1 Semiconductor Materials' },
    { book: 'floyd', where: 'Chapter 16, section 16-1 Introduction to Semiconductors' },
    { book: 'scherz', where: 'Chapter 2, Theory (2.6 Insulators, Conductors, and Semiconductors); Chapter 4, Semiconductors (4.1 Semiconductor Technology)' },
  ],
  tags: ['semiconductor', 'silicon', 'hole', 'doping', 'n-type', 'p-type', 'carriers'],
  blocks: [
    { type: 'text', md:
      'Every diode, transistor and chip in this course is made from a material that is, on its own, a rather poor conductor: **silicon**. To see why that is useful rather than a problem, start with what makes anything conduct (the lesson on [conductors and insulators](#lesson-conductors-and-insulators) covers metals and insulators more fully).\n\n' +
      'A material conducts when it has **charges that are free to move**. In a metal such as copper, each atom lets go of its outermost electron, so the metal is flooded with free electrons — roughly one per atom. In an insulator such as glass or plastic every outer electron is locked into a chemical bond; a modest voltage cannot pry any loose, so practically no current flows.\n\n' +
      'A [[semiconductor]] sits in between. Its outer electrons are held in bonds too, but not so tightly that the ordinary heat of a room cannot shake a few of them loose. And — this is the key — we can **choose** how many free charges it has by adding tiny, controlled amounts of impurity.' },
    { type: 'table', caption: 'Typical resistivity at room temperature (how strongly a 1 m cube of the material opposes current). Note the huge range — and that silicon covers much of it depending on how it is doped.',
      head: ['Material', 'Resistivity (Ω·m)', 'Class'],
      rows: [
        ['Copper', '≈ 1.7 × 10⁻⁸', 'conductor'],
        ['Heavily doped silicon', '≈ 10⁻⁵ to 10⁻³', 'semiconductor'],
        ['Lightly doped silicon', '≈ 0.01 to 1', 'semiconductor'],
        ['Pure (intrinsic) silicon', '≈ 2 × 10³', 'semiconductor'],
        ['Glass', '≈ 10¹⁰ to 10¹⁴', 'insulator'],
      ] },
    { type: 'figure', svg: resistivitySvg(), caption: 'The same numbers on a logarithmic scale, where each step to the right is 100 times more resistance. Copper and glass sit at fixed places near the two ends; silicon can be put anywhere in the shaded span, a range of more than a hundred million to one, just by doping it.' },

    { type: 'text', md:
      '## The silicon crystal\n\n' +
      'A silicon atom has **four** outer (valence) electrons. In a crystal each atom sits at the center of four neighbors and shares one of its electrons with each of them. Every shared pair is a [[covalent bond]]: two electrons that belong to both atoms at once. With four bonds, each atom has a share in eight electrons, which is a very stable arrangement. Germanium, the other classic semiconductor, has the same four-electron structure.\n\n' +
      'At absolute zero every electron is in a bond and the crystal is a perfect insulator. At room temperature the atoms vibrate, and now and then a bond electron gains enough energy to break free. It leaves an empty place behind in the bond.' },
    { type: 'sim', id: 'silicon-lattice', params: { mode: 'pure', temp: 300 }, title: 'Inside pure silicon',
      caption: 'Each line between atoms is a bond holding two electrons. Watch bonds break: every free electron leaves a hole behind. Raise the temperature and pairs appear much more often; lower it and the crystal goes quiet. (Pair numbers are exaggerated so you can see them — in real silicon at room temperature there is only about one pair for every 5 × 10¹² atoms.)' },

    { type: 'text', md:
      '## Holes: the missing electron that moves\n\n' +
      'The empty place in a broken bond is called a [[hole]]. It is not a particle — it is an *absence* — but it behaves remarkably like one. An electron in a neighboring bond can slip sideways into the gap without needing much energy. When it does, the gap has moved to where that electron came from. Repeat this and the hole wanders through the crystal, one bond at a time.\n\n' +
      'Because the hole is a place where an electron (negative) is missing, the region around it has a net **positive** charge. A hole therefore drifts *toward* a negative terminal, just as a positive charge would. So a semiconductor has **two** kinds of carrier: free electrons (negative) and holes (positive).\n\n' +
      'When a free electron meets a hole it can drop back into the bond. Both carriers disappear and the energy is given off as heat (or, in some materials, light). This is [[recombination]]. In steady state, generation and recombination balance.' },
    { type: 'figure', svg: holeHopSvg(), caption: 'Three snapshots of one row of bond electrons with a voltage across the crystal. Each electron only hops one place toward the + side, into the gap beside it, yet the gap itself (the hole) keeps traveling toward the − side, exactly as a positive charge would.' },
    { type: 'callout', kind: 'note', title: 'An everyday picture', md:
      'Think of a row of cars in a traffic jam with one empty space. Each time a car moves forward into the gap, the gap moves one place **backward**. The cars only move one space each, but the gap travels the whole length of the queue. Hole current is like watching the gap.' },

    { type: 'text', md:
      '## Intrinsic silicon\n\n' +
      'Silicon with no impurities is called [[intrinsic semiconductor|intrinsic]]. Every free electron came from a broken bond, so free electrons and holes always come in equal numbers. Their common density is called the intrinsic carrier density $n_i$.' },
    { type: 'formula', tex: 'n = p = n_i', caption: 'Intrinsic material: one hole for every free electron.',
      where: [['n', 'density of free electrons, per cm³'], ['p', 'density of holes, per cm³'], ['n_i', 'intrinsic carrier density — about $1 \\times 10^{10}$ per cm³ for silicon at 300 K']] },
    { type: 'text', md:
      'That sounds like a lot, but a cubic centimeter of silicon contains about $5 \\times 10^{22}$ atoms. So at room temperature only about **one atom in 5 × 10¹²** has a broken bond. That is why pure silicon conducts so poorly.\n\n' +
      '$n_i$ rises **very steeply** with temperature — for silicon it roughly doubles for every 9–10 °C of warming. More carriers means *less* resistance, the opposite of a metal. Semiconductors have a **negative temperature coefficient** of resistance, which is how a thermistor works — and why hot transistors can conduct more than you intended. Germanium has weaker bonds, so it has well over a thousand times more free carriers than silicon at the same temperature, and leaks correspondingly more: that is a big reason silicon took over.' },
    { type: 'check', question: { type: 'tf',
      q: 'In a piece of pure (intrinsic) silicon at room temperature, the number of holes equals the number of free electrons.',
      answer: true,
      explain: 'In intrinsic material every carrier comes from a broken bond, and every broken bond makes exactly one free electron and one hole. So $n = p = n_i$.' } },

    { type: 'text', md:
      '## Doping: choosing the carriers\n\n' +
      '[[Doping]] means adding a tiny, precisely controlled amount of a different element to the crystal. The impurity atoms take the place of silicon atoms in the lattice. Two kinds are used.\n\n' +
      '**N-type.** Add an element with **five** valence electrons — phosphorus, arsenic or antimony. Four of its electrons form bonds with the neighbors; the fifth has no bond to join and is so loosely held that room temperature frees it almost at once. Each impurity atom *donates* one free electron, so it is called a [[donor]]. Having lost an electron, the donor becomes a **fixed positive ion** locked in the lattice.\n\n' +
      '**P-type.** Add an element with **three** valence electrons — boron, gallium or indium. It can complete only three of its four bonds; the fourth is missing an electron, which is a hole. A neighboring electron soon hops in to fill it, so the hole moves off into the crystal and the impurity, now holding an extra electron, becomes a **fixed negative ion**. Each such atom *accepts* an electron, so it is called an [[acceptor]].' },
    { type: 'sim', id: 'silicon-lattice', params: { mode: 'n', temp: 300 }, title: 'Doped silicon',
      caption: 'Start with N-type: each phosphorus donor (P) frees its fifth electron and stays behind as a fixed + ion. Switch to P-type and each boron acceptor (B) grabs an electron, creating a hole and becoming a fixed − ion. Cool the crystal right down to see the carriers freeze back onto their impurity atoms.' },
    { type: 'compare', items: [
      { title: 'N-type silicon', md:
        '* Doped with **donors** (5 valence electrons: P, As, Sb)\n' +
        '* Fixed ions are **positive**\n' +
        '* **Majority carriers: free electrons**\n' +
        '* Minority carriers: holes (from thermal pairs)\n' +
        '* Still electrically **neutral** overall' },
      { title: 'P-type silicon', md:
        '* Doped with **acceptors** (3 valence electrons: B, Ga, In)\n' +
        '* Fixed ions are **negative**\n' +
        '* **Majority carriers: holes**\n' +
        '* Minority carriers: free electrons (from thermal pairs)\n' +
        '* Still electrically **neutral** overall' },
    ] },
    { type: 'callout', kind: 'warning', title: 'N-type is not negatively charged', md:
      'A very common mistake. Every donor atom that releases an electron becomes a positive ion, so the extra electrons are exactly balanced by the ions. A doped crystal has **no net charge** — “N” and “P” describe which carrier is in the majority, not the overall charge.' },

    { type: 'text', md:
      '## Majority and minority carriers\n\n' +
      'Doped material is called **extrinsic**: its carriers come mainly from the impurities. In N-type silicon the free electrons from the donors are the [[majority carrier|majority carriers]]. Thermal pairs still form, so there are a few holes too — the **minority carriers**. Something surprising happens to them: the flood of extra electrons makes it much more likely that any hole meets an electron and recombines, so there are *fewer* holes than in pure silicon. The two densities are tied together by a simple rule:' },
    { type: 'formula', tex: 'n \\cdot p = n_i^2', caption: 'Mass-action law: valid in thermal equilibrium, doped or not.',
      where: [['n', 'free-electron density, per cm³'], ['p', 'hole density, per cm³'], ['n_i', 'intrinsic carrier density, per cm³']] },
    { type: 'text', md:
      'When the donor density $N_D$ is much larger than $n_i$ (the usual case), nearly every donor gives one electron, so $n \\approx N_D$ and $p = n_i^2 / N_D$. For P-type with acceptor density $N_A$: $p \\approx N_A$ and $n = n_i^2 / N_A$.' },
    { type: 'example', title: 'How many minority carriers?',
      problem: 'A silicon wafer is doped with $N_D = 2 \\times 10^{15}$ phosphorus atoms per cm³. Take $n_i = 1 \\times 10^{10}$ per cm³. Find the electron and hole densities, and compare the electron density with pure silicon.',
      steps: [
        'Phosphorus is a donor, so this is N-type and nearly every donor is ionized: $n \\approx N_D = 2 \\times 10^{15}$ per cm³.',
        'Mass-action law: $p = n_i^2 / n = (10^{10})^2 / (2 \\times 10^{15}) = 10^{20} / (2 \\times 10^{15}) = 5 \\times 10^{4}$ per cm³.',
        'Compared with pure silicon, the free electrons went up by a factor $2 \\times 10^{15} / 10^{10} = 2 \\times 10^{5}$ — so the conductivity rises by roughly that much.',
        'Yet the dopant is only $2 \\times 10^{15} / 5 \\times 10^{22}$ ≈ 1 atom in 25 million.',
      ],
      answer: '$n \\approx 2 \\times 10^{15}$ cm⁻³ (majority), $p = 5 \\times 10^{4}$ cm⁻³ (minority).',
      solved: { svg: carrierScaleSvg(),
        caption: 'The example on a logarithmic scale. Doping multiplies the majority carriers by 200,000 and divides the minority carriers by the same 200,000, so the two dots move equal distances away from $n_i$ and the product $n \\cdot p$ stays at $n_i^2$. P-type material with the same doping is the mirror image.' } },
    { type: 'keys', calc: 'sq(1e10)/2e15', title: 'On the calculator: $p = n_i^2 / N_D$',
      caption: 'These powers of ten are not metric prefixes, so enter each with the EXP key (1 EXP 10, 2 EXP 15) and the calculator treats it as one number; the display reads 50000, which is $5 \\times 10^4$.' },
    { type: 'check', question: { type: 'mcq',
      q: 'Which impurity would you add to pure silicon to make **P-type** material?',
      choices: ['Boron (3 valence electrons)', 'Phosphorus (5 valence electrons)', 'Germanium (4 valence electrons)', 'Copper'], answer: 0,
      explain: 'P-type needs an **acceptor**: an atom with only three valence electrons, which leaves a bond one electron short — a hole. Boron is the standard choice. Phosphorus is a donor (N-type); germanium has four electrons and changes nothing.' } },

    { type: 'text', md:
      '## Two ways carriers move: drift and diffusion\n\n' +
      '**Drift.** Put a voltage across the crystal and the electric field pushes the carriers: free electrons drift toward the positive terminal, holes toward the negative terminal. They travel in opposite directions, but because they have opposite charges **both add to the current** in the same direction. This is the familiar kind of current you know from resistors.\n\n' +
      '**Diffusion.** Carriers also move with *no* field at all, simply because they wander randomly. If one region holds many more carriers than its neighbor, more of them wander out than wander in, so there is a net flow from the crowded region to the sparse one — like a drop of ink spreading through water. Diffusion current is what happens the moment P-type and N-type material touch, and it is the starting point of the next lesson, [the PN junction and the diode](#lesson-pn-junction-diode).' },
    { type: 'figure', svg: driftDiffusionSvg(), caption: 'Drift needs a voltage: the field moves electrons and holes in opposite directions, and because their charges are opposite too, both currents point the same way. Diffusion needs only a difference in concentration: more carriers wander out of the crowded end than wander back.' },
    { type: 'sim', id: 'silicon-lattice', params: { mode: 'pure', temp: 420, field: true }, title: 'Drift in an electric field',
      caption: 'With the voltage applied, free electrons drift toward the + plate and holes toward the − plate. Notice the holes move by electrons hopping the other way, bond to bond.' },
    { type: 'check', question: { type: 'mcq',
      q: 'A voltage is applied across a bar of silicon with the **positive** terminal on the right. Which way do the holes drift, and which way does the conventional current they carry flow?',
      choices: ['Holes drift right; their current flows right', 'Holes drift right; their current flows left', 'Holes drift left; their current flows right', 'Holes drift left; their current flows left'], answer: 3, fixedOrder: true,
      explain: 'Holes act as positive charges, so they drift toward the **negative** terminal, to the left. Conventional current is the direction positive charge moves, so their current flows to the left as well. The free electrons drift the other way, to the right, but because their charge is negative that is *also* a current to the left: the two add, they do not cancel.' } },

    { type: 'keypoints', items: [
      'Conduction needs free charges: metals have about one per atom, insulators almost none, semiconductors a small number that we can control.',
      'Silicon and germanium have four valence electrons; in the crystal each atom shares them in four covalent bonds.',
      'Heat breaks bonds and creates **electron–hole pairs**; a hole is a missing bond electron and acts as a positive carrier.',
      'Intrinsic (pure) material: $n = p = n_i$. Semiconductor resistance **falls** as temperature rises.',
      'Donors (5 valence electrons) make **N-type**: majority carriers are electrons. Acceptors (3) make **P-type**: majority carriers are holes.',
      'Doped material stays neutral; the fixed ions balance the carriers. Minority carriers obey $n \\cdot p = n_i^2$.',
      'Drift is carrier motion driven by an electric field; diffusion is motion from high to low concentration.',
    ] },
  ],
  quiz: [
    { type: 'mcq', q: 'How many valence electrons does a silicon atom have?',
      choices: ['1', '3', '4', '5'], answer: 2, fixedOrder: true,
      explain: 'Silicon (like germanium and carbon) has **four** valence electrons, which is why each atom forms four covalent bonds in the crystal.' },
    { type: 'tf', q: 'N-type silicon carries a net negative charge because it has extra free electrons.',
      answer: false,
      explain: 'Each donor that frees an electron becomes a fixed positive ion, so the material stays **neutral**. “N” only says that electrons are the majority carriers.' },
    { type: 'multi', q: 'Which of these elements act as **donors** in silicon? (Select all that apply.)',
      choices: ['Phosphorus', 'Arsenic', 'Boron', 'Antimony', 'Gallium'], answer: [0, 1, 3],
      explain: 'Donors have five valence electrons: phosphorus, arsenic and antimony. Boron and gallium have three and are acceptors.' },
    { type: 'mcq', q: 'What happens to the resistance of a piece of pure silicon as it warms up?',
      choices: ['It increases, like a metal', 'It decreases', 'It stays the same', 'It becomes infinite'], answer: 1,
      explain: 'More thermal energy breaks more bonds, so there are more electron–hole pairs to carry current. The resistance **decreases** — a negative temperature coefficient.' },
    { type: 'match', q: 'Match each term with its description.',
      pairs: [
        ['Hole', 'A missing electron in a bond that acts as a positive carrier'],
        ['Donor', 'An impurity atom that gives up a free electron'],
        ['Acceptor', 'An impurity atom that creates a hole'],
        ['Recombination', 'A free electron falling back into a hole'],
      ],
      explain: 'Holes and free electrons are the carriers; donors and acceptors are the impurities that supply them; recombination removes a pair.' },
    { type: 'order', q: 'Put these materials in order from **lowest** to **highest** resistivity.',
      items: ['Copper', 'Heavily doped silicon', 'Pure silicon', 'Glass'],
      explain: 'Copper is a metal (≈10⁻⁸ Ω·m). Doping makes silicon a fair conductor, pure silicon is poor (≈10³ Ω·m) and glass is an insulator (≈10¹² Ω·m).' },
    { type: 'numeric', q: 'Silicon is doped with $N_A = 1 \\times 10^{16}$ boron atoms per cm³. With $n_i = 1 \\times 10^{10}$ per cm³, what is the density of free electrons (per cm³)?',
      answer: 1e4, unit: '', tolerance: 0.05,
      calc: 'sq(1e10)/1e16',
      explain: 'Boron makes P-type, so $p \\approx N_A = 10^{16}$. Then $n = n_i^2/p = 10^{20}/10^{16} = $ **10⁴ per cm³** — the electrons are now the minority carriers.' },
    { type: 'mcq', q: 'In N-type silicon, the **minority** carriers are…',
      choices: ['free electrons', 'holes', 'donor ions', 'acceptor ions'], answer: 1,
      explain: 'The donors supply lots of free electrons (majority). A few holes still come from thermal pair generation — those are the minority carriers. Ions are fixed and do not carry current.' },
    { type: 'tf', q: 'Diffusion current needs an applied electric field.',
      answer: false,
      explain: 'Diffusion is driven by a **difference in concentration**: carriers spread from where they are crowded to where they are sparse, with or without a field. Drift is the field-driven kind.' },
    { type: 'gen', exercise: 'minority-carriers' },
  ],
});
})();
