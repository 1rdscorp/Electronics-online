/* Magnetism & Electromagnetism — lesson: Electromagnetism and the B-H curve */
(function () {
  'use strict';
  const S = EL.magKit.svg;

  /** Field around a straight wire: side view and two end-on views. */
  function wireSvg() {
    let s = S.open(560, 250, 'The magnetic field around a current-carrying wire forms circles; the right-hand grip rule gives their direction');
    // side view
    const ys = [70, 125, 180];
    // back halves of the field circles, then the wire, then the front halves
    ys.forEach((y) => {
      s += S.path('M60 ' + y + ' A60 15 0 0 1 ' + 180 + ' ' + y, { col: 'field', w: 1.6, dash: '4 4' });
      s += S.head(108, y - 15, Math.PI, 'field', 8);
    });
    s += S.line(120, 228, 120, 50, { col: 'copper', w: 6 });
    ys.forEach((y) => {
      s += S.path('M60 ' + y + ' A60 15 0 0 0 ' + 180 + ' ' + y, { col: 'field', w: 2 });
      s += S.head(132, y + 15, 0, 'field', 9);
    });
    s += S.arrow(200, 150, 200, 92, { col: 'analog', w: 2.5 });
    s += S.t(210, 128, 'I', { col: 'analog', size: 15, anchor: 'start' });
    s += S.t(120, 246, 'current up the wire', { col: 'muted', size: 12.5, weight: 500 });
    s += S.t(120, 20, 'thumb = current', { col: 'analog', size: 13 });
    s += S.t(120, 37, 'fingers curl = field', { col: 'field', size: 13 });
    // end views
    const ring = (cx, cy, out) => {
      let r = '';
      [26, 46].forEach((rad) => {
        r += S.circle(cx, cy, rad, { col: 'field', w: 1.8 });
        // arrowheads on the right and left of each circle: counter-clockwise when the current comes out
        const up = out ? -Math.PI / 2 : Math.PI / 2;
        r += S.head(cx + rad, cy, up, 'field', 8);
        r += S.head(cx - rad, cy, -up, 'field', 8);
      });
      r += out ? S.dot(cx, cy, 11, 'analog') : S.cross(cx, cy, 11, 'analog');
      return r;
    };
    s += ring(330, 118, true);
    s += ring(480, 118, false);
    s += S.t(330, 190, 'current out of', { col: 'ink', size: 13 });
    s += S.t(330, 206, 'the page ⊙', { col: 'ink', size: 13 });
    s += S.t(330, 224, 'field counterclockwise', { col: 'field', size: 12.5, weight: 500 });
    s += S.t(480, 190, 'current into', { col: 'ink', size: 13 });
    s += S.t(480, 206, 'the page ⊗', { col: 'ink', size: 13 });
    s += S.t(480, 224, 'field clockwise', { col: 'field', size: 12.5, weight: 500 });
    return s + S.close();
  }

  /** Electric circuit and magnetic circuit side by side. */
  function circuitSvg() {
    let s = S.open(580, 250, 'An electric circuit and a magnetic circuit compared: emf drives current through resistance, mmf drives flux through reluctance');
    // electric circuit
    s += S.line(60, 60, 60, 105);
    s += S.line(48, 105, 72, 105, { w: 2.5 });
    s += S.line(53, 113, 67, 113, { w: 4 });
    s += S.line(60, 113, 60, 190);
    s += S.line(60, 60, 200, 60);
    s += S.line(60, 190, 200, 190);
    s += S.resistor(200, 60, 200, 190, { len: 60 });
    s += S.t(40, 112, 'E', { col: 'ink', size: 15, anchor: 'end' });
    s += S.t(222, 130, 'R', { col: 'ink', size: 15, anchor: 'start' });
    s += S.arrow(100, 46, 160, 46, { col: 'analog', w: 2.5 });
    s += S.t(130, 36, 'current I', { col: 'analog', size: 13 });
    s += S.t(130, 226, 'I = E / R', { col: 'ink', size: 16, weight: 700 });
    s += S.t(290, 232, '⟷', { col: 'muted', size: 26, weight: 500 });
    // magnetic circuit: rectangular core with an air gap in the right leg
    const x0 = 350;
    const x1 = 540;
    const y0 = 44;
    const y1 = 200;
    const t = 26;
    s += '<path d="M' + x0 + ' ' + y0 + ' H' + x1 + ' V116 H' + (x1 - t) + ' V' + (y0 + t) + ' H' + (x0 + t) + ' V' + (y1 - t) + ' H' + (x1 - t) + ' V128 H' + x1 + ' V' + y1 + ' H' + x0 + ' Z" style="fill:var(--c-metal);stroke:var(--c-line);stroke-width:1"/>';
    // coil on the left leg
    for (let k = 0; k < 6; k++) {
      const y = 78 + k * 16;
      s += S.path('M' + (x0 - 8) + ' ' + (y + 6) + ' L' + (x0 + t + 8) + ' ' + (y - 2), { col: 'copper', w: 4 });
    }
    s += S.line(x0 - 8, 84, x0 - 26, 84, { w: 2 });
    s += S.line(x0 - 8, 164, x0 - 26, 164, { w: 2 });
    s += S.t(x0 - 30, 128, 'N turns', { col: 'copper', size: 12.5, anchor: 'end' });
    s += S.t(x0 - 30, 144, 'current I', { col: 'analog', size: 12.5, anchor: 'end' });
    // flux path
    const m = t / 2;
    s += S.path('M' + (x0 + m) + ' ' + (y1 - m) + ' V' + (y0 + m) + ' H' + (x1 - m) + ' V' + (y1 - m) + ' Z', { col: 'field', w: 2, dash: '7 5' });
    s += S.head(445, y0 + m, 0, 'field', 10);
    s += S.head(445, y1 - m, Math.PI, 'field', 10);
    s += S.t(445, y0 + m - 20, 'flux Φ', { col: 'field', size: 13 });
    s += S.t(x1 - 32, 127, 'air gap', { col: 'bad', size: 12, anchor: 'end', weight: 500 });
    s += S.t(445, 226, 'Φ = F / ℛ', { col: 'ink', size: 16, weight: 700 });
    s += S.t(445, 244, 'F = N·I drives flux around the core', { col: 'muted', size: 12, weight: 500 });
    return s + S.close();
  }

  EL.lesson({
    id: 'electromagnetism',
    subcategory: 'magnetism',
    title: 'Electromagnetism and the B-H curve',
    summary: 'Every current makes a magnetic field: the field around a wire and a coil, magnetomotive force and field intensity, reluctance and the magnetic Ohm’s law, the B-H curve with saturation and hysteresis, and electromagnets.',
    level: 'intermediate',
    minutes: 45,
    objectives: [
      'Use the right-hand grip rule to find the field around a wire and the poles of a coil',
      'Calculate magnetomotive force (ampere-turns) and field intensity $H$',
      'Apply the magnetic Ohm’s law $\\Phi = F/ℛ$ with reluctance $ℛ = l/(\\mu A)$',
      'Read a B-H curve: permeability, saturation, hysteresis, retentivity and coercivity',
      'Explain how an electromagnet works and why it uses a soft-iron core',
    ],
    references: [
      { book: 'grob', where: 'Chapter 14, Electromagnetism (sections 14-1 to 14-6)' },
      { book: 'floyd', where: 'Chapter 7, Magnetism and Electromagnetism (sections 7-2, Electromagnetism, and 7-4, Magnetic Hysteresis)' },
      { book: 'scherz', where: 'Chapter 2, Theory (2.24.1 Electromagnetism, 2.24.8 Inductor Cores)' },
    ],
    tags: ['electromagnetism', 'solenoid', 'right-hand rule', 'mmf', 'ampere-turns', 'field intensity', 'reluctance', 'b-h curve', 'hysteresis', 'saturation', 'electromagnet'],
    blocks: [
      {
        type: 'text',
        md:
          'In 1820 Hans Christian Ørsted noticed that a compass needle twitched whenever he switched on a current in a wire lying nearby. Electricity and magnetism are not separate things: **every electric current is surrounded by a magnetic field**. Permanent magnets get their field from the same source — the spinning and orbiting electrons inside their atoms.\n\n' +
          'Around a straight wire the field lines are circles centered on the wire. The field is strongest close to the wire and fades with distance; double the current and you double the field.',
      },
      { type: 'figure', svg: wireSvg(), caption: 'The field around a straight wire. Grip the wire with your right hand, thumb along the current: your fingers curl the way the field goes.' },
      {
        type: 'callout',
        kind: 'key',
        title: 'The right-hand grip rule',
        md: 'Point the thumb of your **right** hand along the conventional current (+ to −). Your curled fingers show the direction of the field lines around the wire. In end-on drawings, ⊙ is current coming toward you (the point of an arrow) and ⊗ is current going away (its tail feathers).',
      },
      {
        type: 'callout',
        kind: 'book',
        title: 'Electron flow and the left hand',
        md: 'Some textbooks, Grob’s among them, follow the electron flow (− to +) and use the **left** hand instead. Electrons flow the opposite way to conventional current and the opposite hand curls the opposite way, so both rules give the same field. Just never mix one direction of current with the other hand.',
      },
      { type: 'text', md: '## Coils and solenoids' },
      {
        type: 'text',
        md:
          'Wind the wire into a coil and the circles from all the turns add up. Inside the coil they all point the same way, giving a strong, nearly uniform field down the middle; outside, the field looks just like that of a bar magnet. A long coil like this is called a [[solenoid]], and its ends behave as north and south poles.\n\n' +
          'The right-hand grip rule works for coils too, with the roles swapped: curl the fingers of your right hand around the coil in the direction of the current in the turns, and your **thumb points to the north pole**.',
      },
      {
        type: 'sim',
        id: 'solenoid-field',
        caption: 'Change the current, the number of turns and the core. Watch the poles swap when you reverse the current, and see how much more flux the iron core gives.',
      },
      {
        type: 'check',
        question: {
          type: 'mcq',
          q: 'Looking at the left-hand end of a coil, you see the conventional current going around the turns **counterclockwise**. Which pole is that end?',
          choices: ['North', 'South', 'It depends on the core material', 'Neither — coils have no poles'],
          answer: 0,
          explain: 'Curl your right-hand fingers counterclockwise as you look at that end: your thumb points toward you, out of that end. The thumb points to the north pole, so the end you are looking at is north. (Seen from the other end, the same current looks clockwise — that end is south.)',
        },
      },
      { type: 'text', md: '## Magnetomotive force: ampere-turns' },
      {
        type: 'text',
        md:
          'What drives flux around a magnetic path? Each turn of the coil contributes the same push, and each turn carries the whole current, so the push grows with **both** the current and the number of turns. Their product is the [[magnetomotive force]] (mmf), measured in [[ampere-turn|ampere-turns]] (A·t, often written At). It plays the same part in a magnetic circuit that an emf plays in an electric one.',
      },
      {
        type: 'formula',
        tex: 'F = N \\cdot I',
        caption: 'Magnetomotive force of a coil',
        where: [
          ['F', 'magnetomotive force, in ampere-turns (At)'],
          ['N', 'number of turns'],
          ['I', 'current in the coil (A)'],
        ],
      },
      {
        type: 'text',
        md:
          'So 400 turns carrying 0.25 A and 100 turns carrying 1 A both give 100 At, and both produce the same field. The designer chooses between them: more turns of thin wire take less current from a higher voltage; fewer turns of thick wire take more current from a lower voltage.',
      },
      { type: 'text', md: '## Field intensity H' },
      {
        type: 'text',
        md:
          'The same mmf spread along a longer magnetic path is less effective. [[Field intensity]] $H$ is the mmf per meter of path length — the magnetizing force the material actually feels. Its unit is ampere-turns per meter (At/m). A turn is only a count, so the strict SI name of the same unit is the ampere per meter: datasheets that quote H in A/m mean exactly this.',
      },
      {
        type: 'formula',
        tex: 'H = \\frac{F}{l} = \\frac{N \\cdot I}{l} \\qquad B = \\mu H = \\mu_r \\mu_0 H',
        caption: 'Field intensity, and the flux density it produces in a material of permeability µ',
        where: [
          ['H', 'field intensity (magnetizing force), in ampere-turns per meter (At/m)'],
          ['l', 'length of the magnetic path (m) — for a coil, its length; for a ring core, its mean circumference'],
          ['B', 'flux density (T)'],
          ['\\mu', 'permeability of the material (H/m); $\\mu_0 = 4\\pi \\times 10^{-7}$ H/m'],
        ],
      },
      {
        type: 'example',
        title: 'From current to flux density',
        problem: 'A coil of 100 turns, 10 cm long, carries 0.5 A. Find the mmf and the field intensity, then the flux density inside the coil (a) with an air core and (b) wound on a closed iron core with the same 10 cm path, whose relative permeability at this field intensity is 1670.',
        steps: [
          '$F = N \\cdot I = 100 \\times 0.5 = 50$ At.',
          '$H = F/l = 50 / 0.1 = 500$ At/m.',
          '(a) Air: $B = \\mu_0 H = 4\\pi \\times 10^{-7} \\times 500 = 6.28 \\times 10^{-4}$ T, about 0.63 mT.',
          '(b) Iron: $B = \\mu_r \\mu_0 H = 1670 \\times 6.28 \\times 10^{-4} = 1.05$ T. The same 50 ampere-turns give well over a thousand times the flux density.',
          'Check it on the simulation above: set 0.5 A and 100 turns, then switch between the two cores. Raise the current further and the iron’s $\\mu_r$ falls, because the core begins to saturate — the B-H curve below shows why.',
        ],
        answer: '50 At, 500 At/m, 0.63 mT in air, about 1.05 T in the iron core',
      },
      { type: 'text', md: '## Magnetic circuits and reluctance' },
      {
        type: 'text',
        md:
          'Flux in an iron core behaves remarkably like current in a wire. The mmf drives it, and the path opposes it. That opposition is called [[reluctance]], symbol $ℛ$, and it works just like resistance: long, thin paths of low-permeability material have a high reluctance; short, fat paths of iron have a low one. The result is a **magnetic Ohm’s law**.',
      },
      { type: 'figure', svg: circuitSvg(), caption: 'The magnetic circuit is the twin of the electric circuit. Most of the reluctance here is in the small air gap.' },
      {
        type: 'formula',
        tex: '\\Phi = \\frac{F}{ℛ} \\qquad ℛ = \\frac{l}{\\mu_r \\mu_0 A}',
        caption: 'The magnetic Ohm’s law, and the reluctance of a path',
        where: [
          ['\\Phi', 'flux (Wb) — like current'],
          ['F', 'magnetomotive force (At) — like emf'],
          ['ℛ', 'reluctance, in ampere-turns per weber (At/Wb) — like resistance'],
          ['l, A', 'length (m) and cross-section area (m²) of the path'],
        ],
      },
      {
        type: 'table',
        head: ['Electric circuit', 'Magnetic circuit'],
        rows: [
          ['emf $E$ (volts)', 'mmf $F = N I$ (ampere-turns)'],
          ['current $I$ (amperes)', 'flux $\\Phi$ (webers)'],
          ['resistance $R = \\rho l / A$ (ohms)', 'reluctance $ℛ = l/(\\mu A)$ (At/Wb)'],
          ['conductivity of the wire', 'permeability of the core'],
          ['$I = E/R$', '$\\Phi = F/ℛ$'],
          ['series resistances add', 'series reluctances add (iron + air gap)'],
        ],
        caption: 'The analogy between electric and magnetic circuits',
      },
      {
        type: 'example',
        title: 'What a 1 mm air gap does',
        problem: 'An iron ring has a mean length of 20 cm, a cross-section of 4 cm² and µr = 2000. A 200-turn coil on it carries 0.5 A. Find the flux and flux density (a) for the closed ring, (b) after a 1 mm gap is cut in it.',
        steps: [
          'mmf: $F = 200 \\times 0.5 = 100$ At.',
          'Iron: $ℛ_{Fe} = 0.2 / (2000 \\times 4\\pi \\times 10^{-7} \\times 4 \\times 10^{-4}) \\approx 199\\,000$ At/Wb.',
          '(a) $\\Phi = 100 / 199\\,000 = 503$ µWb, so $B = \\Phi/A = 503 \\times 10^{-6} / 4 \\times 10^{-4} \\approx 1.26$ T.',
          'Gap: $ℛ_{gap} = 0.001 / (1 \\times 4\\pi \\times 10^{-7} \\times 4 \\times 10^{-4}) \\approx 1\\,990\\,000$ At/Wb — ten times the whole iron path, from one millimeter of air.',
          '(b) Total $ℛ \\approx 2\\,190\\,000$ At/Wb, so $\\Phi = 100 / 2\\,190\\,000 \\approx 46$ µWb and $B \\approx 0.11$ T.',
        ],
        answer: '(a) about 503 µWb, 1.26 T; (b) about 46 µWb, 0.11 T',
      },
      {
        type: 'keys',
        calc: { expr: '0.2/(2000*4*pi*1e-7*4e-4)', eng: false },
        title: 'On the calculator: the reluctance of the iron ring, $ℛ = l/(\\mu_r \\mu_0 A)$',
        caption: 'Keep the whole bottom line inside parentheses. Without them the calculator divides by 2000 and then multiplies by everything that follows.',
      },
      {
        type: 'text',
        md:
          'Air gaps dominate magnetic circuits. That is bad news for a motor (the rotor needs some clearance, so it is kept as small as possible) and good news for an inductor that must not saturate: a small deliberate gap makes the inductance depend on the gap rather than on the iron’s varying permeability (more in [Inductors and inductance](#lesson-inductors)).',
      },
      {
        type: 'check',
        question: {
          type: 'numeric',
          q: 'A coil of 250 turns carries 0.8 A on a core whose magnetic path has a reluctance of 400,000 At/Wb. What flux does it produce?',
          answer: 0.0005,
          unit: 'Wb',
          calc: [{ expr: '250*0.8', label: 'mmf $F = NI$ (At)', unit: 'At' }, { expr: 'Ans/400e3', label: 'Flux $\\Phi = F/ℛ$' }],
          explain: '$F = 250 \\times 0.8 = 200$ At, so $\\Phi = F/ℛ = 200 / 400\\,000 = 5 \\times 10^{-4}$ Wb = 0.5 mWb.',
        },
      },
      { type: 'text', md: '## The B-H curve' },
      {
        type: 'text',
        md:
          'For air, $B = \\mu_0 H$ is a straight line. For iron it is not: the permeability changes as the iron is magnetized, so the relation is drawn as a graph — the **B-H curve** or magnetization curve.\n\n' +
          '- At first, a small $H$ swings the most easily turned domains into line and $B$ climbs steeply: the permeability is high.\n' +
          '- Beyond the **knee** of the curve most domains are already aligned. Each extra ampere-turn gives less and less extra flux.\n' +
          '- Eventually all the domains are aligned and the iron is in [[magnetic saturation]]: from then on $B$ only grows as slowly as it would in air. Silicon steel saturates at about 1.5–2 T, ferrites at 0.3–0.5 T.\n\n' +
          'Saturation matters in practice. A transformer or inductor driven into saturation suddenly loses its inductance and draws a huge current; a saturated electromagnet gets no stronger however much current you push through it.',
      },
      { type: 'text', md: '## Hysteresis' },
      {
        type: 'text',
        md:
          'Now reduce $H$ again. The domains do not all swing back: the flux density comes down along a *different*, higher path, and at $H = 0$ some flux remains. Iron “remembers” how it was magnetized — this lag is [[magnetic hysteresis]].\n\n' +
          '- The flux density left at $H = 0$ is the [[retentivity]] (remanence, $B_r$).\n' +
          '- The reverse field intensity needed to bring $B$ back to zero is the [[coercivity]] ($H_c$).\n' +
          '- Taking the material all the way around, with $H$ alternating, traces a closed loop: the **hysteresis loop**. Its area is the energy lost as heat in each cycle, in every cubic meter of material.',
      },
      {
        type: 'sim',
        id: 'bh-hysteresis',
        caption: 'Sweep the magnetizing force back and forth and watch the domains and the loop. Compare soft iron, ferrite and a hard magnet material, and try demagnetizing.',
      },
      {
        type: 'compare',
        items: [
          {
            title: 'Narrow loop: soft magnetic material',
            md: 'Low coercivity and little area inside the loop. Easy to magnetize and demagnetize, with little energy lost per cycle — what you want for **transformer, motor and inductor cores**, which are taken around the loop 60 times a second on the power line (or far faster in a switch-mode supply).',
          },
          {
            title: 'Wide loop: hard magnetic material',
            md: 'High retentivity **and** high coercivity: once magnetized it stays magnetized and resists stray fields trying to demagnetize it — what you want for **permanent magnets** and for magnetic recording, where the stored pattern must survive.',
          },
        ],
      },
      {
        type: 'reveal',
        title: 'How do you demagnetize something?',
        md: 'Take the material around its hysteresis loop many times while gradually reducing the amplitude of the alternating field to zero. Each loop is smaller than the last, and the material spirals in to $B = 0$. This is how “degaussing” coils, tape erasers and the demagnetizer in an old color television worked. Heating a magnet above its Curie temperature (770 °C for iron) also destroys its magnetism.',
      },
      { type: 'text', md: '## Electromagnets' },
      {
        type: 'text',
        md:
          'An [[electromagnet]] is a coil wound on a soft-iron core. The core multiplies the coil’s flux many times over, and because soft iron has such a low coercivity, the magnetism almost vanishes when the current stops: the air gap in any practical electromagnet is enough to wipe out the little that the iron would otherwise keep. Unlike a permanent magnet, an electromagnet can be switched on and off, reversed, and made stronger or weaker with the current — up to the point where the core saturates.\n\n' +
          'Electromagnets work relays, door locks, solenoid valves, loudspeakers (with a permanent magnet) and scrap-yard lifting magnets. The coils of MRI scanners are superconducting electromagnets carrying hundreds of amperes with no resistance at all.',
      },
      {
        type: 'callout',
        kind: 'safety',
        title: 'Switching coils off',
        md: 'Any coil with an iron core stores energy in its field. Interrupt its current suddenly and that energy produces a large voltage spike — the [[inductive kick]] — which can arc across switch contacts or destroy the transistor driving it. Fit a [[flyback diode]] across DC coils ([Relays, motors and generators](#lesson-relays-and-motors) shows the circuit). And remember a lifting magnet drops its load the instant its power fails.',
      },
      {
        type: 'keypoints',
        items: [
          'Every current makes a magnetic field. Around a wire it forms circles: thumb along the current, fingers give the field (right-hand grip rule, conventional current).',
          'A coil’s field is like a bar magnet’s; curl right-hand fingers with the current in the turns and the thumb points to N.',
          'Magnetomotive force $F = N I$ (ampere-turns) drives flux; field intensity $H = N I / l$ (At/m) is mmf per meter of path; $B = \\mu H$.',
          'Magnetic Ohm’s law: $\\Phi = F/ℛ$, with reluctance $ℛ = l/(\\mu A)$ in At/Wb. Air gaps have huge reluctance.',
          'The B-H curve of iron is steep at first, bends at the knee and flattens at saturation.',
          'Hysteresis: B lags behind H. Retentivity $B_r$ is what is left at $H = 0$; coercivity $H_c$ is the reverse H needed to remove it. The loop area is energy lost per cycle.',
          'Soft magnetic materials (narrow loops) make cores and electromagnets; hard ones (wide loops) make permanent magnets.',
        ],
      },
    ],
    quiz: [
      {
        type: 'mcq',
        q: 'A long straight wire carries a current. What shape are the magnetic field lines around it?',
        choices: ['Circles centered on the wire', 'Straight lines parallel to the wire', 'Straight lines pointing away from the wire', 'A figure-of-eight around the two ends'],
        answer: 0,
        explain: 'The field around a straight conductor forms concentric circles in planes at right angles to the wire; the right-hand grip rule gives their direction.',
      },
      {
        type: 'numeric',
        q: 'A relay coil has 2500 turns and draws 24 mA. What is its magnetomotive force?',
        answer: 60,
        unit: 'At',
        calc: '2500*24e-3',
        explain: '$F = N I = 2500 \\times 0.024 = 60$ ampere-turns.',
      },
      {
        type: 'numeric',
        q: 'A coil produces 150 At along a magnetic path 25 cm long. What is the field intensity H?',
        answer: 600,
        unit: 'At/m',
        calc: '150/0.25',
        explain: '$H = F/l = 150 / 0.25 = 600$ At/m.',
      },
      {
        type: 'tf',
        q: 'Doubling the number of turns on a coil, with the same current, doubles its magnetomotive force.',
        answer: true,
        explain: '$F = N I$, so mmf is proportional to the number of turns (as long as the current is the same).',
      },
      {
        type: 'mcq',
        q: 'A 0.5 mm air gap is cut in an iron core. What happens to the flux produced by the same coil current?',
        choices: ['It falls a lot, because the gap adds a large reluctance in series', 'It rises, because air has no resistance', 'It stays the same, because the gap is so small', 'It reverses direction'],
        answer: 0,
        explain: 'Air has $\\mu_r = 1$, against perhaps 2000 for iron, so even a thin gap can have more reluctance than the whole iron path. Series reluctances add, so the flux drops.',
      },
      {
        type: 'match',
        q: 'Match each term on a B-H curve with its meaning.',
        pairs: [
          ['Saturation', 'Extra H gives almost no extra B'],
          ['Retentivity', 'B left when H returns to zero'],
          ['Coercivity', 'Reverse H needed to bring B to zero'],
          ['Hysteresis', 'B lags behind changes in H'],
        ],
        explain: 'Retentivity (remanence) and coercivity are the two places where the hysteresis loop crosses the axes; saturation is where it flattens out.',
      },
      {
        type: 'mcq',
        q: 'Which material is best for the core of a 60 Hz power transformer?',
        choices: [
          'A soft material with a narrow hysteresis loop',
          'A hard material with a wide hysteresis loop',
          'Any material, since hysteresis only matters for DC',
          'A material with the highest possible retentivity',
        ],
        answer: 0,
        explain: 'The core goes around its loop every cycle and the loop area is lost as heat each time, so a narrow loop (low coercivity, low loss) is essential.',
      },
      {
        type: 'numeric',
        q: 'A ring core has a mean path length of 0.15 m, a cross-section of 3 cm² and µr = 1000. What is its reluctance? (Use µ0 = 4π × 10⁻⁷ H/m.)',
        answer: 397887,
        unit: 'At/Wb',
        tolerance: 0.02,
        calc: '0.15/(1000*4*pi*1e-7*3e-4)',
        explain: '$ℛ = l/(\\mu_r \\mu_0 A) = 0.15 / (1000 \\times 4\\pi \\times 10^{-7} \\times 3 \\times 10^{-4}) \\approx 398\\,000$ At/Wb.',
      },
      {
        type: 'order',
        q: 'Put these in order as the field intensity H applied to a demagnetized piece of iron is increased from zero.',
        items: [
          'B rises steeply as domains swing into line easily',
          'The curve bends over at the knee',
          'Most domains are aligned and B rises only slowly',
          'Saturation: B grows no faster than in air',
        ],
        explain: 'This is the initial magnetization curve: steep, knee, then saturation.',
      },
      { type: 'gen', exercise: 'mmf-ampere-turns' },
      { type: 'gen', exercise: 'reluctance-flux' },
    ],
  });
})();
