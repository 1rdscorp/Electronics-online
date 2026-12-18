/* Magnetism & Electromagnetism — lesson: Magnetic fields and flux */
(function () {
  'use strict';
  const S = EL.magKit.svg;

  /** Flux through an area: the lines that pass through the frame. */
  function fluxSvg() {
    let s = S.open(520, 230, 'Field lines passing through an area A: the flux is the total field through the area');
    const ys = [38, 62, 86, 110, 134, 158, 182, 206];
    ys.forEach((y) => {
      const inside = y > 66 && y < 176;
      s += S.line(20, y, 500, y, { col: 'field', w: inside ? 2.4 : 1.4, dash: inside ? '' : '5 5' });
      s += S.head(inside ? 420 : 440, y, 0, inside ? 'field' : 'muted', 9);
    });
    // the area, seen slightly from the side
    s += S.path('M236 60 L284 84 L284 190 L236 166 Z', { fill: 'none', col: 'accent', w: 2.5 });
    s += '<path d="M236 60 L284 84 L284 190 L236 166 Z" style="fill:var(--c-accent);opacity:.14"/>';
    s += S.t(260, 222, 'area A', { col: 'accent', size: 14 });
    s += S.t(118, 24, 'lines outside A are not counted', { col: 'muted', size: 12.5, weight: 500 });
    s += S.t(400, 24, 'flux Φ = all the field through A', { col: 'field', size: 13 });
    s += S.t(130, 222, 'B = Φ / A', { col: 'ink', size: 15, weight: 700 });
    s += S.t(400, 222, 'B: how crowded the lines are', { col: 'muted', size: 12.5, weight: 500 });
    return s + S.close();
  }

  /** A soft-iron ring gives the field an easy path around the space inside it. */
  function shieldSvg() {
    const cx = 260;
    const cy = 125;
    let s = S.open(520, 250, 'A high-permeability ring diverts the field lines around the space inside it');
    s += S.circle(cx, cy, 61, { col: 'metal', w: 18 });
    s += S.circle(cx, cy, 52, { col: 'line', w: 1 });
    s += S.circle(cx, cy, 70, { col: 'line', w: 1 });
    const P = (r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
    const f = (p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    // lines that go around the top (clockwise on screen) and the bottom
    // lines nearer the axis enter the wall nearer its sides and run around its inner part, so no two lines cross
    [[-46, 66, 48], [-22, 57, 22], [22, 57, 22], [46, 66, 48]].forEach(([d, r, e]) => {
      const y0 = cy + d;
      const top = d < 0;
      const thIn = top ? 180 - e : 180 + e;
      const thOut = top ? e : 360 - e;
      const pin = P(r, thIn);
      const pout = P(r, thOut);
      const t = (th) => {
        const a = (th * Math.PI) / 180;
        return top ? [Math.sin(a), Math.cos(a)] : [-Math.sin(a), -Math.cos(a)];
      };
      const ti = t(thIn);
      const to = t(thOut);
      const L = 12 + 0.45 * e;
      const d1 = 'M20 ' + y0 + ' C150 ' + y0 + ' ' + f([pin[0] - L * ti[0], pin[1] - L * ti[1]]) + ' ' + f(pin) +
        ' A' + r + ' ' + r + ' 0 0 ' + (top ? 1 : 0) + ' ' + f(pout) +
        ' C' + f([pout[0] + L * to[0], pout[1] + L * to[1]]) + ' 370 ' + y0 + ' 500 ' + y0;
      s += S.path(d1, { col: 'field', w: 2 });
      s += S.head(110, y0, 0, 'field', 8);
      s += S.head(470, y0, 0, 'field', 8);
    });
    [[-100, -16], [-78, -12], [78, 12], [100, 16]].forEach(([d, b]) => {
      const y0 = cy + d;
      s += S.path('M20 ' + y0 + ' Q260 ' + (y0 + b) + ' 500 ' + y0, { col: 'field', w: 1.6 });
      s += S.head(470, y0 + b * 0.12, 0.02 * Math.sign(-b), 'field', 8);
    });
    s += S.t(cx, cy - 4, 'almost no', { col: 'good', size: 13 });
    s += S.t(cx, cy + 13, 'field inside', { col: 'good', size: 13 });
    s += S.t(cx, 244, 'soft-iron or mu-metal ring', { col: 'ink', size: 13.5 });
    s += S.t(70, 14, 'field from outside', { col: 'field', size: 12.5 });
    return s + S.close();
  }

  /** A Hall plate: current along it, field into the page, carriers pushed to one edge. */
  function hallSvg() {
    let s = S.open(520, 250, 'Hall effect: a magnetic field pushes the moving charge carriers to one edge of a thin plate, giving a small voltage across it');
    s += S.rect(130, 80, 240, 90, { fill: 'silicon', col: 'line', w: 1.5, rx: 3, op: 0.9 });
    // field into the page
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) s += S.cross(165 + i * 58, 108 + j * 36, 7, 'field');
    // carriers crowding the top edge
    for (let k = 0; k < 11; k++) s += '<circle cx="' + (140 + k * 21.5) + '" cy="88" r="3.4" style="fill:var(--c-analog)"/>';
    for (let k = 0; k < 4; k++) s += '<circle cx="' + (170 + k * 60) + '" cy="160" r="3" style="fill:var(--c-analog);opacity:.45"/>';
    // current leads
    s += S.line(30, 125, 130, 125);
    s += S.line(370, 125, 420, 125);
    s += S.arrow(50, 108, 110, 108, { col: 'analog', w: 2.5 });
    s += S.t(80, 98, 'current I', { col: 'analog', size: 13 });
    // Hall voltage pick-offs
    s += S.line(250, 80, 250, 44);
    s += S.line(250, 44, 460, 44);
    s += S.line(460, 44, 460, 103);
    s += S.line(250, 170, 250, 214);
    s += S.line(250, 214, 460, 214);
    s += S.line(460, 214, 460, 147);
    s += S.circle(460, 125, 22, { col: 'accent', fill: 'simBg', w: 2.5 });
    s += S.t(460, 131, 'V', { col: 'accent', size: 16, weight: 700 });
    s += S.t(498, 131, 'V_H', { col: 'accent', size: 13 }).replace('V_H', 'V<tspan dy="4" style="font-size:10px">H</tspan>');
    s += S.t(242, 66, 'carriers pushed to this edge', { col: 'analog', size: 12.5, anchor: 'end', weight: 500 });
    s += S.t(250, 240, 'B into the page (⊗)', { col: 'field', size: 13 });
    return s + S.close();
  }

  EL.lesson({
    id: 'magnetic-fields',
    subcategory: 'magnetism',
    title: 'Magnetic fields and flux',
    summary: 'What a magnetic field is and how to picture it: poles and field lines, magnetic flux and flux density, permeability and the three kinds of magnetic material, shielding, the Earth’s field and Hall-effect sensors.',
    level: 'beginner',
    minutes: 35,
    objectives: [
      'Describe a magnetic field with poles and field lines, and predict when magnets attract or repel',
      'Define magnetic flux (weber) and flux density (tesla), and use $B = \\Phi/A$',
      'Explain permeability and classify materials as ferromagnetic, paramagnetic or diamagnetic',
      'Explain how magnetic shielding works and describe the Earth’s magnetic field',
      'Describe how a Hall-effect sensor turns a magnetic field into a voltage',
    ],
    references: [
      { book: 'grob', where: 'Chapter 13, Magnetism (sections 13-1 to 13-9)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (section 7-1, The Magnetic Field)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.1 Electromagnetism, 2.24.2 Magnetic Fields and Their Influence)' },
    ],
    tags: ['magnet', 'magnetic field', 'flux', 'flux density', 'tesla', 'weber', 'permeability', 'shielding', 'hall effect'],
    blocks: [
      {
        type: 'text',
        md:
          'Hold a magnet near a paper clip and the clip jumps across the gap. Nothing visible connects them, yet the magnet clearly reaches out into the space around it. That region of influence is a [[magnetic field]].\n\n' +
          'You cannot see the field, but you can map it. Put a small compass anywhere near the magnet and its needle swings around to line up with the field at that spot. Join up the directions the needle points and you get **field lines** — the curves you see when iron filings are sprinkled on paper over a magnet.',
      },
      {
        type: 'sim',
        id: 'magnet-field-lines',
        caption: 'Drag the compass around the magnet and watch the needle follow the field lines. Switch to two magnets and compare like and unlike poles.',
      },
      {
        type: 'text',
        md:
          'Field lines follow a few simple rules:\n\n' +
          '- Outside a magnet they run from its **north** pole to its **south** pole; inside the magnet they carry on from south back to north. Every line is a **closed loop**.\n' +
          '- The direction of a line is the way the north end of a compass needle would point.\n' +
          '- Lines never cross: at any point the field has only one direction.\n' +
          '- Where the lines are crowded the field is **strong**; where they spread out it is weak. That is why the field is strongest at the poles.',
      },
      {
        type: 'callout',
        kind: 'key',
        title: 'Poles always come in pairs',
        md: 'The ends of a magnet, where the field is concentrated, are its [[magnetic pole|poles]]. **Like poles repel, unlike poles attract.** Break a bar magnet in half and you do not get a lone north and a lone south: you get two complete, smaller magnets, each with both poles. Nobody has ever found an isolated magnetic pole.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Two bar magnets lie end to end, with the north pole of one facing the north pole of the other. What happens to the field lines in the gap between them?',
          choices: [
            'They bend away from each other, leaving a near field-free spot in the middle — the magnets repel',
            'They run straight across the gap from one magnet to the other — the magnets attract',
            'They cross each other in the middle of the gap',
            'There is no field in the gap at all',
          ],
          answer: 0,
          explain: 'Both poles push lines outward, and lines never cross, so they bend away sideways. The crowded, sideways-bent lines show the repulsion. Between unlike poles the lines run straight across the gap and the magnets attract.',
        },
      },
      { type: 'text', md: '## Magnetic flux and flux density' },
      {
        type: 'text',
        md:
          'To put numbers on a field we need two quantities.\n\n' +
          '**[[Magnetic flux]]** $\\Phi$ (the Greek letter phi) is the *total amount* of field passing through a surface — think of it as how many field lines go through. Its unit is the [[weber]] (Wb). A weber is a lot of flux; electronic devices deal in milliwebers and microwebers.\n\n' +
          '**[[Flux density]]** $B$ is how *concentrated* the flux is: the flux through each square meter of area at right angles to the field. Its unit is the [[tesla]] (T), one weber per square meter. Flux density is what a compass needle, a Hall sensor or a moving wire actually responds to — it is what people usually mean by “the strength of the field”.',
      },
      { type: 'figure', svg: fluxSvg(), caption: 'Flux is the total field through an area; flux density is the flux per unit area.' },
      {
        type: 'formula',
        tex: 'B = \\frac{\\Phi}{A} \\qquad \\Phi = B \\cdot A',
        caption: 'Flux density is flux per unit area (with the area at right angles to the field)',
        where: [
          ['B', 'flux density, in teslas (T) — 1 T = 1 Wb/m²'],
          ['\\Phi', 'magnetic flux, in webers (Wb)'],
          ['A', 'area at right angles to the field, in square meters (m²)'],
        ],
      },
      {
        type: 'example',
        title: 'Flux density at a pole face',
        problem: 'The flat pole face of a magnet measures 2 cm × 3 cm and 180 µWb of flux leaves it. What is the flux density at the face?',
        steps: [
          'Convert the area to square meters: $A = 0.02 \\times 0.03 = 6 \\times 10^{-4}$ m².',
          '$B = \\Phi / A = 180 \\times 10^{-6} / 6 \\times 10^{-4}$.',
          '$B = 0.3$ T, or 300 mT.',
        ],
        answer: '0.3 T',
      },
      {
        type: 'example',
        title: 'Flux in a transformer core',
        problem: 'A transformer core has a cross-section of 4 cm² and is designed to run at a peak flux density of 1.2 T. How much flux is that?',
        steps: [
          '$A = 4$ cm² $= 4 \\times 10^{-4}$ m² (1 cm² is $10^{-4}$ m²).',
          '$\\Phi = B \\cdot A = 1.2 \\times 4 \\times 10^{-4} = 4.8 \\times 10^{-4}$ Wb.',
          'That is 480 µWb, or 0.48 mWb.',
        ],
        answer: '480 µWb',
      },
      {
        type: 'keys',
        calc: '180e-6/6e-4',
        unit: 'T',
        title: 'On the calculator: the pole-face example, $B = \\Phi/A$',
        caption: 'Where a power of ten is a metric prefix, key the prefix with SHIFT; any other power goes in with the EXP key, which keeps the number and its exponent together.',
      },
      {
        type: 'callout',
        kind: 'warning',
        title: 'Common mistake: square centimeters',
        md: 'A centimeter is $10^{-2}$ m, but a **square** centimeter is $10^{-2} \\times 10^{-2} = 10^{-4}$ m². Convert an area with $10^{-2}$ and every answer is out by a factor of 100. A quick check: an iron core rarely works above 2 T, so if a core comes out at 120 T, look at the area first.',
      },
      {
        type: 'table',
        head: ['Field', 'Typical flux density'],
        rows: [
          ['The Earth’s field at the surface', '25–65 µT'],
          ['Fridge magnet, at its surface', 'about 5 mT'],
          ['Ferrite (ceramic) magnet, at its surface', '0.1–0.3 T'],
          ['Neodymium magnet, at its surface', '0.3–0.6 T'],
          ['Gap of a loudspeaker magnet', 'about 1 T'],
          ['Saturated silicon-steel transformer core', 'about 1.6–2 T'],
          ['Hospital MRI scanner', '1.5–3 T'],
        ],
        caption: 'Some flux densities for scale',
      },
      {
        type: 'callout',
        kind: 'note',
        title: 'Older units',
        md: 'Some datasheets still use the CGS units: the **gauss** (G) for flux density, where 1 T = 10,000 G (so 1 mT = 10 G), and the **maxwell** for flux, where 1 Wb = 10⁸ maxwells — one maxwell was pictured as one field line.',
      },
      {
        type: 'reveal',
        title: 'What if the area is tilted?',
        md: 'Only the part of the field that goes **through** the surface counts. Tilt a loop of area $A$ so that its face makes an angle $\\theta$ with the position where it squarely faces the field, and the flux through it falls to $\\Phi = B A \\cos\\theta$. Edge-on ($\\theta = 90°$) no flux passes through at all. A generator uses exactly this: turning a coil in a field makes the flux through it rise and fall (see [Electromagnetic induction](#lesson-electromagnetic-induction)).',
      },
      { type: 'text', md: '## Permeability: how materials take a field' },
      {
        type: 'text',
        md:
          'Put a piece of iron in a magnetic field and the field lines crowd into it: iron carries flux hundreds or thousands of times more easily than air. That ability is called [[permeability]], $\\mu$. The permeability of empty space (and, very nearly, of air) is $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m. It is usually more convenient to compare a material with that: its [[relative permeability]] $\\mu_r = \\mu/\\mu_0$ has no unit, and is 1 for air.\n\n' +
          'Iron is so permeable because it is made of tiny regions called **domains**, each already a little magnet. Normally the domains point every which way and cancel out. An outside field swings them into line, and their fields add to it. That is also why a magnet attracts an unmagnetized nail: the magnet magnetizes the nail first (the near end becomes an opposite pole), then attracts it.',
      },
      {
        type: 'table',
        head: ['Type', 'Relative permeability', 'Behavior', 'Examples'],
        rows: [
          ['[[Ferromagnetic material|Ferromagnetic]]', 'large: about 100 to over 100,000', 'Strongly attracted; can be magnetized; can saturate', 'Iron, steel, nickel, cobalt, silicon steel, ferrites, mu-metal'],
          ['[[Paramagnetic material|Paramagnetic]]', 'very slightly more than 1', 'Very weakly attracted', 'Aluminum, platinum, air, oxygen'],
          ['[[Diamagnetic material|Diamagnetic]]', 'very slightly less than 1', 'Very weakly repelled', 'Copper, silver, gold, bismuth, water, plastics'],
        ],
        caption: 'The three kinds of magnetic behavior. For practical purposes paramagnetic and diamagnetic materials are “non-magnetic”: $\\mu_r \\approx 1$.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Soft magnetic materials',
            md: 'Easy to magnetize and they let go of their magnetism when the field is removed. Used where the field must change: transformer and motor cores (silicon steel), relay cores, inductor cores. **Ferrites** are ceramic magnetic materials that hardly conduct electricity, so they work at high frequencies — switch-mode power supply cores, AM radio antenna rods, the lumps on USB cables.',
          },
          {
            title: 'Hard magnetic materials',
            md: 'Hard to magnetize, but once magnetized they stay that way: **permanent magnets**. Alnico (aluminum-nickel-cobalt alloys), hard ferrite (fridge magnets, loudspeakers), neodymium-iron-boron (the strongest: motors, headphones, the arm that moves a hard disk’s heads) and samarium-cobalt (high temperatures).',
          },
        ],
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Which material would you choose for the core of a power-line transformer?',
          choices: ['Silicon steel', 'Copper', 'Aluminum', 'Brass'],
          answer: 0,
          explain: 'A core must carry as much flux as possible for a given winding, so it must be a soft ferromagnetic material with a high permeability. Copper, aluminum and brass all have $\\mu_r \\approx 1$.',
        },
      },
      { type: 'text', md: '## Magnetic shielding' },
      {
        type: 'text',
        md:
          'There is no such thing as a magnetic insulator: a field passes straight through plastic, wood, copper and air. To keep a field away from something sensitive you do the opposite of insulating — you give the field an **easier** path. Surround the space with a high-permeability material and the field lines crowd into the material and travel around the inside space instead of through it. This is [[magnetic shielding]].',
      },
      { type: 'figure', svg: shieldSvg(), caption: 'A ring of high-permeability material carries the field around the space it encloses.' },
      {
        type: 'text',
        md:
          'Steel cans around sensitive transformers and sensors, and boxes of **mu-metal** (a nickel–iron alloy with an enormous permeability) around photomultiplier tubes and old cathode-ray tubes, all work this way. Static and low-frequency magnetic fields need ferromagnetic shields; a copper or aluminum box stops electric fields and high-frequency interference, but does nothing to a steady magnetic field.',
      },
      { type: 'text', md: '## The Earth’s magnetic field' },
      {
        type: 'text',
        md:
          'The Earth behaves as if it had a huge bar magnet inside it, roughly lined up with its axis. That is what a compass responds to. The end of a compass needle that points north is called its north pole — short for *north-seeking* pole. Since unlike poles attract, the magnetic pole up near the geographic North Pole must actually be a magnetic **south** pole.\n\n' +
          'The Earth’s field is weak — about 50 µT — and it does not run exactly north–south: the angle between magnetic and true north (the *declination*) depends on where you are and drifts slowly over the years. The field also dips into the ground at an angle that is steep near the poles and almost horizontal near the equator. Phone compass chips measure all three components of this field with tiny magnetic sensors.',
      },
      { type: 'text', md: '## Hall-effect sensors' },
      {
        type: 'text',
        md:
          'How does an electronic circuit measure a magnetic field? The commonest way is the [[Hall effect]]. Pass a current along a thin plate of semiconductor. The moving charge carriers are pushed sideways by any magnetic field at right angles to the plate, so they pile up along one edge. That leaves a small voltage across the plate — the Hall voltage — proportional to the flux density and to the current. Reverse the field and the voltage reverses.',
      },
      { type: 'figure', svg: hallSvg(), caption: 'A Hall plate: current along it, field through it, and a voltage across it.' },
      {
        type: 'text',
        md:
          'The raw Hall voltage is only microvolts to millivolts, so a Hall-effect **sensor** chip combines the plate with an amplifier. **Linear** sensors give an output voltage proportional to B — typically centered on half the supply, rising for one pole and falling for the other. **Switch** and **latch** types give a digital output that changes when the field passes a threshold.\n\n' +
          'You will find them sensing the rotor position in brushless fans and motors, measuring wheel and shaft speed, detecting when a laptop lid or phone cover closes, and measuring current without touching the wire, by sensing the field the current produces. [Sensors, transducers and measurement](#lesson-sensors-and-measurement) sets Hall sensors beside the other ways of measuring position, speed and current.',
      },
      {
        type: 'formula',
        tex: 'V_{out} = V_{Q} + S \\cdot B',
        caption: 'Output of a linear Hall-effect sensor',
        where: [
          ['V_{out}', 'output voltage (V)'],
          ['V_{Q}', 'quiescent output with no field — often half the supply voltage'],
          ['S', 'sensitivity from the datasheet, e.g. in mV/mT'],
          ['B', 'flux density through the sensor (mT); its sign depends on which pole faces the sensor'],
        ],
      },
      {
        type: 'example',
        title: 'Reading a Hall sensor',
        problem: 'A linear Hall sensor on a 5 V supply has a quiescent output of 2.5 V and a sensitivity of 5 mV/mT. With a magnet nearby its output reads 2.85 V. What flux density does it see?',
        steps: [
          'The change from the no-field output is $2.85 - 2.5 = 0.35$ V = 350 mV.',
          '$B = 350 \\text{ mV} / 5 \\text{ mV/mT} = 70$ mT.',
          'The output rose, so the pole facing the sensor is the one that drives it upward (the datasheet says which).',
        ],
        answer: '70 mT',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Strong magnets need respect',
        md: 'Neodymium magnets snap together hard enough to pinch skin and shatter (they are brittle). Keep strong magnets away from pacemakers and other implants, away from bank cards and mechanical watches, and well away from small children — two swallowed magnets can attract each other through the walls of the gut.',
      },
      {
        type: 'keypoints',
        items: [
          'A magnetic field surrounds every magnet; field lines run from N to S outside the magnet, form closed loops, never cross, and crowd together where the field is strong.',
          'Like poles repel and unlike poles attract. Poles always come in N–S pairs.',
          'Flux $\\Phi$ (webers) is the total field through an area; flux density $B = \\Phi/A$ (teslas, Wb/m²) is how concentrated it is. 1 T = 10,000 G.',
          'Permeability $\\mu$ measures how easily a material carries flux; $\\mu_r = \\mu/\\mu_0$ with $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m. Ferromagnetic materials have huge $\\mu_r$; para- and diamagnetic ones have $\\mu_r \\approx 1$.',
          'Soft magnetic materials (silicon steel, ferrite) make cores; hard ones make permanent magnets.',
          'Shielding works by giving the field an easier path through high-permeability material, not by blocking it.',
          'The Earth’s field is about 50 µT; a compass’s north end points to a magnetic south pole near the geographic North Pole.',
          'A Hall-effect sensor gives a voltage proportional to the flux density through it.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'Outside a bar magnet, magnetic field lines run…',
        choices: ['from the north pole to the south pole', 'from the south pole to the north pole', 'from the middle of the magnet outward to both poles', 'in straight lines away from the magnet'],
        answer: 0,
        explain: 'By convention a field line points the way a compass’s north end would point: out of the N pole, around, and into the S pole. Inside the magnet the line continues from S back to N, closing the loop.',
      },
      {
        type: 'numeric',
        q: 'A flux of 0.6 mWb passes at right angles through an area of 5 cm². What is the flux density?',
        answer: 1.2,
        unit: 'T',
        calc: '0.6e-3/5e-4',
        explain: '$B = \\Phi/A = 0.6 \\times 10^{-3} / 5 \\times 10^{-4} = 1.2$ T.',
      },
      {
        type: 'numeric',
        q: 'A Hall sensor reads 40 mT over a 1.5 cm² area at right angles to a uniform field. How much flux passes through that area?',
        answer: 6e-6,
        unit: 'Wb',
        tolerance: 0.02,
        calc: '40e-3*1.5e-4',
        explain: '$\\Phi = B \\cdot A = 0.04 \\times 1.5 \\times 10^{-4} = 6 \\times 10^{-6}$ Wb = 6 µWb.',
      },
      {
        type: 'tf',
        q: 'If a bar magnet is snapped in half, one piece is a north pole and the other is a south pole.',
        answer: false,
        explain: 'Each piece becomes a complete magnet with its own N and S poles. Magnetic poles always come in pairs.',
      },
      {
        type: 'multi',
        q: 'Which of these are ferromagnetic? Select all that apply.',
        choices: ['Iron', 'Nickel', 'Copper', 'Ferrite', 'Aluminum'],
        answer: [0, 1, 3],
        explain: 'Iron, nickel and cobalt (and alloys and ferrites made from them) are ferromagnetic. Copper is diamagnetic and aluminum is paramagnetic; both have $\\mu_r$ extremely close to 1. (Physicists call the ferrites *ferrimagnetic*, because of the way their atoms line up, but in a circuit they behave like any other ferromagnetic core.)',
      },
      {
        type: 'match',
        q: 'Match each quantity with its unit.',
        pairs: [
          ['Magnetic flux Φ', 'weber (Wb)'],
          ['Flux density B', 'tesla (T)'],
          ['Permeability µ', 'henry per meter (H/m)'],
          ['Relative permeability µr', 'no unit (a ratio)'],
        ],
        explain: '1 T = 1 Wb/m². $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m, and $\\mu_r$ is the ratio $\\mu/\\mu_0$.',
      },
      {
        type: 'mcq',
        q: 'Why does a box of mu-metal protect a sensitive circuit from a nearby transformer’s field?',
        choices: [
          'Its very high permeability gives the field an easy path around the inside of the box',
          'It is a magnetic insulator that the field cannot enter',
          'It absorbs the field and turns it into heat',
          'Its high electrical conductivity reflects the field',
        ],
        answer: 0,
        explain: 'There are no magnetic insulators. A high-permeability shield works by diverting the flux through its walls, leaving the enclosed space nearly field-free.',
      },
      {
        type: 'tf',
        q: 'The magnetic pole near the Earth’s geographic North Pole is a magnetic south pole.',
        answer: true,
        explain: 'It attracts the north (north-seeking) end of a compass needle, and unlike poles attract — so it must be a south pole.',
      },
      {
        type: 'numeric',
        q: 'A linear Hall sensor has a no-field output of 1.65 V and a sensitivity of 2 mV/mT. Its output falls to 1.53 V. What is the size of the flux density through it, in mT?',
        answer: 60,
        unit: 'mT',
        calc: [{ expr: '1.65-1.53', label: 'Size of the change in output (V)', unit: 'V' }, { expr: 'Ans/2e-3', label: 'Divide by 2 mV per mT: $|B|$ in mT' }],
        explain: 'The output changed by $1.53 - 1.65 = -0.12$ V = −120 mV. $|B| = 120/2 = 60$ mT; the fall tells you the field points the opposite way to one that makes the output rise.',
      },
      { type: 'gen', exercise: 'flux-density-from-flux' },
      { type: 'gen', exercise: 'flux-from-density' },
    ],
  });
})();
